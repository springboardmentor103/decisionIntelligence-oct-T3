package com.infosys.backend;

import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("!test")
public class CommunityDataInitializer implements CommandLineRunner {

    private final CommunityRepository communityRepository;
    private final UserRepository userRepository;

    public CommunityDataInitializer(CommunityRepository communityRepository, UserRepository userRepository) {
        this.communityRepository = communityRepository;
        this.userRepository = userRepository;
    }

    @Override
    public void run(String... args) {
        if (communityRepository.count() > 0) {
            return;
        }

        User admin = userRepository.findAll().stream().findFirst().orElse(null);

        List<Community> defaults = List.of(
                createCommunity("Fullstack Engineers Hub", "A collaborative community for software engineers comparing frameworks, architectures, and tech stacks.", "Technology", 1420, "code", "React, Spring Boot, Architecture, Java", admin),
                createCommunity("Career Growth & Mentorship", "Discussions on career progression, tech transitions, interview prep, and salary negotiations.", "Career", 980, "briefcase", "Promotion, Resume, Hiring, Mentorship", admin),
                createCommunity("AI & Machine Learning Explorers", "Exploring deep learning, LLMs, model fine-tuning, and production deployment strategies.", "Technology", 2150, "sparkles", "AI, LLM, Python, Neural Networks", admin),
                createCommunity("Global Nomads & Travelers", "Remote work spots, budget backpacking itineraries, travel gear, and visa tips.", "Travel", 740, "globe", "Remote Work, Backpacking, Visas, Hotels", admin),
                createCommunity("Personal Finance & Wealth", "Smart investments, index funds, FIRE journey, taxation, and personal budgeting.", "Finance", 1830, "trending-up", "Investing, FIRE, Stocks, Budgeting", admin),
                createCommunity("Mindful Living & Wellness", "Holistic health routines, mindfulness habits, work-life harmony, and mental wellbeing.", "Lifestyle", 610, "heart", "Mindfulness, Health, Meditation, Habits", admin)
        );

        communityRepository.saveAll(defaults);
    }

    private Community createCommunity(String name, String desc, String category, int memberCount, String icon, String tags, User creator) {
        Community c = new Community();
        c.setName(name);
        c.setDescription(desc);
        c.setCategory(category);
        c.setMemberCount(memberCount);
        c.setIconName(icon);
        c.setTags(tags);
        c.setIsPublic(true);
        c.setCreatedBy(creator);
        return c;
    }
}
