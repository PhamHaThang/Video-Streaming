package com.streamingvideo.notification_service.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.io.UnsupportedEncodingException;

@Service
@Slf4j
public class EmailService {

    @Value("${app.email.from-email}")
    private String fromEmail;

    @Value("${app.email.from-name}")
    private String fromName;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    private final JavaMailSender javaMailSender;
    private final TemplateEngine templateEngine;

    public EmailService(JavaMailSender javaMailSender, TemplateEngine templateEngine) {
        this.javaMailSender = javaMailSender;
        this.templateEngine = templateEngine;
    }

    @Async
    public void sendPasswordResetEmail(String toEmail, String otp, String displayName) {
        log.info("Preparing password reset email for: {}", toEmail);

        Context context = new Context();
        context.setVariable("otp", otp);
        context.setVariable("displayName", displayName);

        String htmlBody = templateEngine.process("password-reset", context);

        sendEmail(toEmail, "Yêu cầu đặt lại mật khẩu - Streaming Video Platform", htmlBody);
    }

    @Async
    public void sendVerificationEmail(String toEmail, String token, String displayName) {
        log.info("Preparing email verification for: {}", toEmail);

        Context context = new Context();
        context.setVariable("displayName", displayName);
        context.setVariable("token", token);
        context.setVariable("verifyUrl", frontendUrl + "/verify-email?token=" + token);

        String htmlBody = templateEngine.process("email-verification", context);

        sendEmail(toEmail, "Xác thực địa chỉ email - Streaming Video Platform", htmlBody);
    }

    private void sendEmail(String to, String subject, String htmlBody) {
        try {
            MimeMessage message = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail, fromName);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true); // true indicates html

            javaMailSender.send(message);
            log.info("Email sent to {}", to);
        } catch (MessagingException | UnsupportedEncodingException ex) {
            log.error("Failed to send email to {}", to, ex);
        }
    }
}
