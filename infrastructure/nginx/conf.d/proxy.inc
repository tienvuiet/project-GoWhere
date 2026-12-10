client_max_body_size 1m;
proxy_connect_timeout 5s;
proxy_read_timeout 30s;
proxy_send_timeout 30s;

add_header X-Content-Type-Options nosniff always;
add_header X-Frame-Options DENY always;
add_header Referrer-Policy strict-origin-when-cross-origin always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=(self)" always;
add_header Content-Security-Policy "default-src 'self'; img-src 'self' data:; connect-src $gowhere_connect_sources; object-src 'none'; base-uri 'self'; frame-ancestors 'none'" always;

set $backend http://backend:8080;
set $frontend http://frontend:8080;

location = /healthz {
    access_log off;
    return 204;
}

location /actuator/ {
    return 404;
}

location /api/ {
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Request-ID $request_id;
    proxy_pass $backend;
}

location = /ws {
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $connection_upgrade;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Request-ID $request_id;
    proxy_read_timeout 75s;
    proxy_send_timeout 75s;
    proxy_buffering off;
    proxy_pass $backend;
}

location / {
    proxy_set_header Host $host;
    proxy_set_header X-Request-ID $request_id;
    proxy_pass $frontend;
}
