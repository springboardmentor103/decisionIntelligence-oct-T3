package com.infosys.backend.config;

import com.infosys.backend.User;
import com.infosys.backend.UserRepository;
import com.infosys.backend.entity.Community;
import com.infosys.backend.entity.Decision;
import com.infosys.backend.entity.Option;
import com.infosys.backend.repository.CommunityRepository;
import com.infosys.backend.repository.DecisionRepository;
import com.infosys.backend.repository.OptionRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CommunityRepository communityRepository;
    private final DecisionRepository decisionRepository;
    private final OptionRepository optionRepository;

    public DataInitializer(
            UserRepository userRepository,
            CommunityRepository communityRepository,
            DecisionRepository decisionRepository,
            OptionRepository optionRepository) {
        this.userRepository = userRepository;
        this.communityRepository = communityRepository;
        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
    }

    @Override
    public void run(String... args) {
        if (communityRepository.count() > 0) {
            return; // Data already initialized
        }

        // 1. Seed Default Users
        User admin = userRepository.findByEmail("admin@decisionhub.com").orElseGet(() ->
                userRepository.save(new User("Surya Teja", "admin@decisionhub.com", "admin123"))
        );
        User alex = userRepository.findByEmail("alex@decisionhub.com").orElseGet(() ->
                userRepository.save(new User("Alex Morgan", "alex@decisionhub.com", "alex123"))
        );

        // 2. Seed Communities across all 6 required categories
        Community techCommunity = communityRepository.save(new Community(
                "Fullstack Engineers Hub",
                "A collaborative community for software engineers comparing frameworks, architectures, and tech stacks.",
                "Technology",
                admin,
                1420,
                true,
                "code",
                "React, Spring Boot, Architecture, Java"
        ));

        Community careerCommunity = communityRepository.save(new Community(
                "Career Growth & Mentorship",
                "Discussions on career progression, tech transitions, interview prep, and salary negotiations.",
                "Career",
                admin,
                980,
                true,
                "briefcase",
                "Promotion, Resume, Hiring, Mentorship"
        ));

        Community eduCommunity = communityRepository.save(new Community(
                "Higher Studies & Certifications",
                "A hub for students and professionals exploring MS vs MTech, AWS/GCP certifications, and online degrees.",
                "Education",
                alex,
                750,
                true,
                "academic-cap",
                "Certifications, Masters, Learning, Books"
        ));

        Community travelCommunity = communityRepository.save(new Community(
                "Nomad Explorers & Travel",
                "Travel enthusiasts planning weekend getaways, budget expeditions, and remote work retreats.",
                "Travel",
                alex,
                560,
                true,
                "globe",
                "Destinations, Nomads, Roadtrips, Budget"
        ));

        Community financeCommunity = communityRepository.save(new Community(
                "Smart Personal Finance",
                "Crowdsourcing decisions on tax-saving instruments, investment diversification, and early retirement.",
                "Finance",
                admin,
                1130,
                true,
                "chart-bar",
                "Mutual Funds, Stocks, Savings, Tax"
        ));

        Community lifestyleCommunity = communityRepository.save(new Community(
                "Productive Living & Wellness",
                "Balancing remote work, mental wellness, daily routines, and home office ergonomics.",
                "Lifestyle",
                alex,
                640,
                true,
                "heart",
                "Ergonomics, Health, Productivity, Remote"
        ));

        // 3. Seed Decisions & Options matching prompt test cases

        // Case 1: Total votes = 100 -> Java: 50 (50%), Python: 30 (30%), JavaScript: 20 (20%)
        Decision case1Decision = new Decision(
                techCommunity,
                admin,
                "Select Core Backend Technology Stack",
                "Evaluating the primary backend framework for high-throughput microservices in our upcoming enterprise platform.",
                LocalDateTime.now().plusDays(7),
                "ACTIVE",
                true
        );
        case1Decision = decisionRepository.save(case1Decision);
        optionRepository.save(new Option(case1Decision, "Java", 50));
        optionRepository.save(new Option(case1Decision, "Python", 30));
        optionRepository.save(new Option(case1Decision, "JavaScript", 20));

        // Case 2: Total votes = 10 -> Java: 7 (70%), Python: 3 (30%)
        Decision case2Decision = new Decision(
                careerCommunity,
                admin,
                "Preferred First Language for New Engineers",
                "Which programming language should junior hires learn first to grasp foundational software engineering concepts?",
                LocalDateTime.now().plusDays(5),
                "ACTIVE",
                true
        );
        case2Decision = decisionRepository.save(case2Decision);
        optionRepository.save(new Option(case2Decision, "Java", 7));
        optionRepository.save(new Option(case2Decision, "Python", 3));

        // Case 3: Total votes = 0 -> All options 0%
        Decision case3Decision = new Decision(
                eduCommunity,
                alex,
                "Next Virtual Workshop Topic",
                "Vote for the upcoming weekend hands-on masterclass topic.",
                LocalDateTime.now().plusDays(10),
                "ACTIVE",
                true
        );
        case3Decision = decisionRepository.save(case3Decision);
        optionRepository.save(new Option(case3Decision, "Microservices with Spring Boot", 0));
        optionRepository.save(new Option(case3Decision, "AI-Powered Fullstack Development", 0));
        optionRepository.save(new Option(case3Decision, "Cloud-Native DevOps with Kubernetes", 0));

        // Additional Realistic Decisions for remaining categories
        Decision travelDecision = new Decision(
                travelCommunity,
                alex,
                "Annual Team Offsite Destination",
                "Help us decide where our engineering team should gather for our annual strategy and relaxation offsite.",
                LocalDateTime.now().plusDays(14),
                "ACTIVE",
                true
        );
        travelDecision = decisionRepository.save(travelDecision);
        optionRepository.save(new Option(travelDecision, "Goa Beach Resort", 25));
        optionRepository.save(new Option(travelDecision, "Coorg Hill Station", 15));
        optionRepository.save(new Option(travelDecision, "Kerala Backwaters", 10));

        Decision financeDecision = new Decision(
                financeCommunity,
                admin,
                "Best Emergency Fund Strategy for Young Professionals",
                "What allocation provides the optimal balance of immediate liquidity versus inflation defense?",
                LocalDateTime.now().plusDays(20),
                "ACTIVE",
                true
        );
        financeDecision = decisionRepository.save(financeDecision);
        optionRepository.save(new Option(financeDecision, "High-Yield Savings Account", 40));
        optionRepository.save(new Option(financeDecision, "Liquid Mutual Funds", 24));
        optionRepository.save(new Option(financeDecision, "Fixed Deposit Ladder", 16));

        Decision lifestyleDecision = new Decision(
                lifestyleCommunity,
                alex,
                "Work-From-Home Ergonomics Priority",
                "When outfitting a home office on a set budget, which upgrade yields the highest ergonomic benefit?",
                LocalDateTime.now().plusDays(3),
                "ACTIVE",
                true
        );
        lifestyleDecision = decisionRepository.save(lifestyleDecision);
        optionRepository.save(new Option(lifestyleDecision, "Ergonomic Chair", 30));
        optionRepository.save(new Option(lifestyleDecision, "Standing Desk Converter", 18));
        optionRepository.save(new Option(lifestyleDecision, "Dual Monitor Arm Setup", 12));
    }
}
