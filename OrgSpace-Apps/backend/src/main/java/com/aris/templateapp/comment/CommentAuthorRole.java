package com.aris.templateapp.comment;

import com.aris.templateapp.common.persistence.PersistableEnum;
import com.aris.templateapp.common.persistence.PersistableEnumConverter;
import com.fasterxml.jackson.annotation.JsonValue;
import jakarta.persistence.Converter;

/** Peran pengirim pada komentar template (`client` atau `provider` pemilik template). */
public enum CommentAuthorRole implements PersistableEnum {

    CLIENT("client"),
    PROVIDER("provider");

    private final String value;

    CommentAuthorRole(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }

    @Converter(autoApply = true)
    public static class JpaConverter extends PersistableEnumConverter<CommentAuthorRole> {
        public JpaConverter() {
            super(CommentAuthorRole.class);
        }
    }
}
