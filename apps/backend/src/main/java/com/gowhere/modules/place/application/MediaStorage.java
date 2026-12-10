package com.gowhere.modules.place.application;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.time.Duration;

/** Stores place media under application-owned object keys. */
public interface MediaStorage {
    void upload(String objectKey, InputStream source, long contentLength, String contentType) throws IOException;

    URI createReadUrl(String objectKey, Duration validity);

    void delete(String objectKey) throws IOException;
}
