package io.github.waraujodev.devrunner;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class DevRunnerApplication {

    public static void main(String[] args) {
        SpringApplication.run(DevRunnerApplication.class, args);
    }
}
