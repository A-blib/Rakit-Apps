package com.aris.templateapp.billing;

import com.aris.templateapp.common.exception.ApiException;
import com.aris.templateapp.common.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

/**
 * Midtrans Snap (halaman bayar) dan cek status transaksi. Sandbox atau production hanya ditentukan konfigurasi
 * ({@code MIDTRANS_IS_PRODUCTION}), kodenya sama (demo-payment-gateway.md bagian 9).
 */
@Slf4j
@Component
public class MidtransClient {

    private static final Duration TIMEOUT = Duration.ofSeconds(15);

    private final String serverKey;
    private final String snapUrl;
    private final String apiUrl;
    private final RestClient restClient;

    public MidtransClient(@Value("${app.midtrans.server-key:}") String serverKey,
                          @Value("${app.midtrans.production:false}") boolean production) {
        this.serverKey = serverKey == null ? "" : serverKey.strip();
        this.snapUrl = production ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";
        this.apiUrl = production ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
        this.restClient = RestClient.builder()
                .requestFactory(new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(TIMEOUT).build()))
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Basic " + Base64.getEncoder()
                        .encodeToString((this.serverKey + ":").getBytes(StandardCharsets.UTF_8)))
                .build();
    }

    public boolean enabled() {
        return !serverKey.isEmpty();
    }

    /** Membuat transaksi Snap; {@code redirectUrl} dibuka app di browser. */
    @SuppressWarnings("unchecked")
    public Snap createSnap(String orderCode, int amount, String itemName, String customerName, String email) {
        if (!enabled()) {
            throw new ApiException(ErrorCode.PAYMENT_NOT_CONFIGURED,
                    "Pembayaran belum disiapkan: isi MIDTRANS_SERVER_KEY di .env backend.");
        }
        Map<String, Object> body = Map.of(
                "transaction_details", Map.of("order_id", orderCode, "gross_amount", amount),
                // Nama item dibatasi 50 karakter oleh Midtrans.
                "item_details", List.of(Map.of("id", orderCode, "price", amount, "quantity", 1,
                        "name", itemName.length() > 50 ? itemName.substring(0, 50) : itemName)),
                // Email kosong ditolak validasi Midtrans, jadi hanya dikirim jika ada.
                "customer_details", email == null || email.isBlank()
                        ? Map.of("first_name", customerName == null ? "Pengguna" : customerName)
                        : Map.of("first_name", customerName == null ? "Pengguna" : customerName, "email", email));
        try {
            Map<String, Object> result = restClient.post().uri(snapUrl + "/snap/v1/transactions")
                    .body(body).retrieve().body(Map.class);
            return new Snap((String) result.get("token"), (String) result.get("redirect_url"));
        } catch (RestClientException e) {
            log.warn("Gagal membuat transaksi Midtrans {}: {}", orderCode, e.getMessage());
            throw new ApiException(ErrorCode.PAYMENT_GATEWAY_FAILED);
        }
    }

    /**
     * Status transaksi langsung dari Midtrans (sumber kebenaran, bukan isi webhook). Null jika transaksi belum ada di
     * Midtrans (user belum memilih metode bayar di halaman Snap) atau Midtrans tidak bisa dihubungi.
     */
    @SuppressWarnings("unchecked")
    public Status status(String orderCode) {
        if (!enabled()) {
            return null;
        }
        try {
            Map<String, Object> r = restClient.get().uri(apiUrl + "/v2/{id}/status", orderCode)
                    .retrieve().body(Map.class);
            return toStatus(r);
        } catch (RestClientException | NumberFormatException e) {
            log.warn("Gagal cek status Midtrans {}: {}", orderCode, e.getMessage());
            return null;
        }
    }

    /**
     * Cadangan saat {@link #status} tidak menemukan transaksi: DANA (Snap Open API) dicatat Midtrans dengan order_id
     * miliknya sendiri, jadi {@code /v2/{order_id}/status} menjawab 404 walau sudah lunas. Status per token Snap tetap
     * memakai order_id kita.
     * shortcut: endpoint ini dipakai halaman Snap dan tidak ada di referensi API publik Midtrans; jika berubah, simpan
     * transaction_id dari webhook lalu cek {@code /v2/{transaction_id}/status}.
     */
    @SuppressWarnings("unchecked")
    public Status snapStatus(String orderCode, String snapToken) {
        if (!enabled() || snapToken == null || snapToken.isBlank()) {
            return null;
        }
        try {
            Map<String, Object> r = restClient.get().uri(snapUrl + "/snap/v1/transactions/{token}/status", snapToken)
                    .retrieve().body(Map.class);
            // Token milik order lain tidak boleh melunasi order ini.
            return r != null && orderCode.equals(r.get("order_id")) ? toStatus(r) : null;
        } catch (RestClientException | NumberFormatException e) {
            log.warn("Gagal cek status Snap {}: {}", orderCode, e.getMessage());
            return null;
        }
    }

    private static Status toStatus(Map<String, Object> r) {
        if (r == null || r.get("transaction_status") == null) {
            return null;
        }
        return new Status((String) r.get("transaction_status"), (String) r.get("fraud_status"),
                new BigDecimal(String.valueOf(r.get("gross_amount"))), (String) r.get("payment_type"),
                (String) r.get("transaction_id"));
    }

    /** signature_key webhook = SHA512(order_id + status_code + gross_amount + server key). */
    public boolean validSignature(String orderId, String statusCode, String grossAmount, String signature) {
        if (!enabled() || orderId == null || statusCode == null || grossAmount == null || signature == null) {
            return false;
        }
        try {
            byte[] hash = MessageDigest.getInstance("SHA-512")
                    .digest((orderId + statusCode + grossAmount + serverKey).getBytes(StandardCharsets.UTF_8));
            return MessageDigest.isEqual(HexFormat.of().formatHex(hash).getBytes(StandardCharsets.UTF_8),
                    signature.toLowerCase().getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public record Snap(String token, String redirectUrl) {
    }

    public record Status(String transactionStatus, String fraudStatus, BigDecimal grossAmount, String paymentType,
                         String transactionId) {
    }
}
