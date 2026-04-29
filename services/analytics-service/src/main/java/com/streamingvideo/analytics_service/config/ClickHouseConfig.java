package com.streamingvideo.analytics_service.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;
import com.clickhouse.jdbc.ClickHouseDataSource;
import java.sql.SQLException;
import java.util.Properties;

/**
 * ClickHouse DataSource configuration.
 * Uses the custom app.clickhouse.* properties from config-server
 * to create the JDBC DataSource and JdbcTemplate.
 */
@Configuration
public class ClickHouseConfig {

    @Value("${app.clickhouse.url:jdbc:clickhouse://localhost:8123/analytics_db}")
    private String url;

    @Value("${app.clickhouse.username:default}")
    private String username;

    @Value("${app.clickhouse.password:}")
    private String password;

    @Bean
    public DataSource clickHouseDataSource() throws SQLException {
        Properties properties = new Properties();
        properties.setProperty("user", username);
        properties.setProperty("password", password);
        return new ClickHouseDataSource(url, properties);
    }

    @Bean
    public JdbcTemplate jdbcTemplate(DataSource clickHouseDataSource) {
        return new JdbcTemplate(clickHouseDataSource);
    }
}
