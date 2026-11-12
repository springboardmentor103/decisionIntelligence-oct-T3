package com.infosys.backend;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Creates demo data on startup. The H2 database is in-memory, so it is wiped
 * on every restart. Runs only with the "dev" profile, which is the default for
 * local development (see application.properties).
 */
@Component
@Profile("dev")
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private static final String DEMO_EMAIL = "demo@decisionhub.com";
    private static final String DEMO_PASSWORD = "password123";

    private final UserRepository userRepository;
    private final DecisionRepository decisionRepository;
    private final DecisionOptionRepository optionRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository,
                      DecisionRepository decisionRepository,
                      DecisionOptionRepository optionRepository,
                      PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (decisionRepository.count() > 0) {
            return;
        }

        User demoUser = userRepository.findByEmail(DEMO_EMAIL)
                .orElseGet(() -> userRepository.save(
                        new User("Demo User", DEMO_EMAIL, passwordEncoder.encode(DEMO_PASSWORD))));

        Decision singleChoice = decisionRepository.save(new Decision(
                "Choose our next team offsite",
                "Pick one destination for the quarterly team offsite.",
                LocalDateTime.now().plusDays(7),
                ChoiceType.SINGLE,
                demoUser
        ));
        optionRepository.saveAll(List.of(
                new DecisionOption(singleChoice, "Goa"),
                new DecisionOption(singleChoice, "Manali"),
                new DecisionOption(singleChoice, "Kerala")
        ));

        Decision multipleChoice = decisionRepository.save(new Decision(
                "Which benefits should we prioritise?",
                "Select every benefit you would like the company to invest in.",
                LocalDateTime.now().plusDays(14),
                ChoiceType.MULTIPLE,
                demoUser
        ));
        optionRepository.saveAll(List.of(
                new DecisionOption(multipleChoice, "Health insurance top-up"),
                new DecisionOption(multipleChoice, "Remote work budget"),
                new DecisionOption(multipleChoice, "Learning stipend"),
                new DecisionOption(multipleChoice, "Gym membership")
        ));

        log.info("Seeded demo polls {}. Login with {} / {}",
                new Object[]{singleChoice.getId() + " and " + multipleChoice.getId(), DEMO_EMAIL, DEMO_PASSWORD});
    }
}
