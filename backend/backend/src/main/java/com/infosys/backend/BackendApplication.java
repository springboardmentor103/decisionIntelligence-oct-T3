package com.infosys.backend;

import java.io.IOException;
import java.net.URISyntaxException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
public class BackendApplication {

	public static void main(String[] args) {
		if (System.getProperty("decisionhub.data-dir") == null) {
			System.setProperty("decisionhub.data-dir", resolveDataDirectory());
		}
		SpringApplication.run(BackendApplication.class, args);
	}

	private static String resolveDataDirectory() {
		try {
			Path codeLocation = Path.of(BackendApplication.class.getProtectionDomain()
					.getCodeSource().getLocation().toURI());
			Path applicationDirectory = Files.isDirectory(codeLocation)
					? codeLocation
					: codeLocation.getParent();

			for (Path directory = applicationDirectory; directory != null; directory = directory.getParent()) {
				if (Files.exists(directory.resolve("pom.xml"))) {
					return createDataDirectory(directory.resolve("data"));
				}
			}
			return createDataDirectory(applicationDirectory.resolve("data"));
		} catch (URISyntaxException | IOException exception) {
			throw new IllegalStateException("Could not resolve the persistent database directory", exception);
		}
	}

	private static String createDataDirectory(Path dataDirectory) throws IOException {
		return Files.createDirectories(dataDirectory).toAbsolutePath().normalize()
				.toString().replace('\\', '/');
	}

}
