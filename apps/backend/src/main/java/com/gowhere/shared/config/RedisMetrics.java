package com.gowhere.shared.config;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;

@Configuration(proxyBeanMethods = false)
@EnableScheduling
@Profile("!migrate")
public class RedisMetrics {
    private final RedisConnectionFactory factory;
    private final AtomicInteger reachable = new AtomicInteger();

    public RedisMetrics(RedisConnectionFactory factory, MeterRegistry meters) {
        this.factory = factory;
        Gauge.builder("gowhere.redis.reachable", reachable, AtomicInteger::get)
                .description("Redis responds to a periodic PING").register(meters);
    }

    @Bean
    static ThreadPoolTaskScheduler taskScheduler() {
        var scheduler = new ThreadPoolTaskScheduler();
        scheduler.setThreadNamePrefix("redis-probe-");
        return scheduler;
    }

    @Scheduled(fixedDelay = 15_000)
    void probe() {
        try (var connection = factory.getConnection()) {
            reachable.set("PONG".equals(connection.ping()) ? 1 : 0);
        } catch (RedisConnectionFailureException exception) {
            reachable.set(0);
        }
    }
}
