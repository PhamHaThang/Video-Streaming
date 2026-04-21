package com.streamingvideo.config_server;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.config.server.EnableConfigServer;

/**
 * Spring Cloud Config Server — Centralized Configuration Management.
 *
 * <p>Cung cấp cấu hình tập trung cho tất cả microservices.
 * Hỗ trợ multiple profiles (dev, staging, prod) và config refresh.
 *
 * <p>Endpoint: GET http://localhost:8888/{service-name}/{profile}
 */
@SpringBootApplication
@EnableConfigServer
public class ConfigServerApplication {

	public static void main(String[] args) {
		SpringApplication.run(ConfigServerApplication.class, args);
	}

}
