package com.maitrikatta.api.problems;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** What a browser tells about an error in the website. */
record ProblemReport(@NotBlank @Size(max = 300) String message, @NotBlank @Size(max = 300) String path,
                     @Size(max = 1500) String stack, @Size(max = 300) String browser) {
}
