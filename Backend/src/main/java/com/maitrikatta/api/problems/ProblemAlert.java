package com.maitrikatta.api.problems;

/** Something went wrong that the owner should hear about now. */
public record ProblemAlert(ProblemLog.Source source) {
}
