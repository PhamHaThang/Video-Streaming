package com.streamingvideo.video_service.config;

import com.streamingvideo.video_service.entity.Category;
import com.streamingvideo.video_service.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {
    private final CategoryRepository categoryRepository;

    @Override
    public void run(String... args) throws Exception {
        if (categoryRepository.count() == 0) {
            log.info("Bảng Category đang trống. Tiến hành seed category data...");
            List<Category> categories = List.of(
                    Category.builder().name("Giải Trí").slug("giai-tri").description("Video giải trí, hài hước, show truyền hình").iconUrl("Film").sortOrder(1).build(),
                    Category.builder().name("Giáo Dục").slug("giao-duc").description("Bài giảng, khóa học, hướng dẫn").iconUrl("BookOpen").sortOrder(2).build(),
                    Category.builder().name("Âm Nhạc").slug("am-nhac").description("MV, cover, nhạc trực tiếp, podcast").iconUrl("Music").sortOrder(3).build(),
                    Category.builder().name("Thể Thao").slug("the-thao").description("Highlights, phân tích trận đấu").iconUrl("Trophy").sortOrder(4).build(),
                    Category.builder().name("Công Nghệ").slug("cong-nghe").description("Review sản phẩm, hướng dẫn lập trình").iconUrl("Cpu").sortOrder(5).build(),
                    Category.builder().name("Du Lịch").slug("du-lich").description("Vlog du lịch, khám phá").iconUrl("Compass").sortOrder(6).build(),
                    Category.builder().name("Ẩm Thực").slug("am-thuc").description("Nấu ăn, review quán ăn").iconUrl("Utensils").sortOrder(7).build(),
                    Category.builder().name("Gaming").slug("gaming").description("Stream game, walkthrough, esports").iconUrl("Gamepad2").sortOrder(8).build(),
                    Category.builder().name("Khác").slug("other").description("Khác").iconUrl("Tag").sortOrder(99).build()
            );

            categoryRepository.saveAll(categories);
            log.info("Đã tạo thành công {} danh mục mặc định.", categories.size());
        } else {
            log.info("Dữ liệu Category đã tồn tại, bỏ qua bước seed data.");
        }
    }
}
