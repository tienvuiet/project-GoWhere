package com.gowhere;

import java.util.TimeZone;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.core.env.Profiles;

@SpringBootApplication
public class GoWhereApplication {
    public static void main(String[] args) {
        TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
        var context = SpringApplication.run(GoWhereApplication.class, args);
        if (context.getEnvironment().acceptsProfiles(Profiles.of("migrate"))) {
            context.close();
        }
    }
}
