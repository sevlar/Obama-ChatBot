
import test from "node:test";
import assert from "node:assert/strict";

import {
    normaliseText,
    tokenise,
    containsPhrase,
    processInput
} from "../engine/inputProcessor.js";

test("Converts uppercase text to lowercase", () => {
    assert.equal(
        normaliseText("HELLO OBAMA"),
        "hello obama"
    );
});

test("Removes unnecessary punctuation", () => {
    assert.equal(
        normaliseText("Hello, Obama!!!"),
        "hello obama"
    );
});

test("Normalises excessive whitespace", () => {
    assert.equal(
        normaliseText("  Hello   Obama  "),
        "hello obama"
    );
});

test("Expands common contractions", () => {
    assert.equal(
        normaliseText("I'm interested"),
        "i am interested"
    );
});

test("Preserves negation", () => {
    assert.equal(
        normaliseText("I don't understand"),
        "i do not understand"
    );
});

test("Handles curly apostrophes", () => {
    assert.equal(
        normaliseText("I’m interested"),
        "i am interested"
    );
});

test("Preserves question words", () => {
    assert.equal(
        normaliseText("Why did you introduce it?"),
        "why did you introduce it"
    );
});

test("Preserves numerical information", () => {
    assert.equal(
        normaliseText("Election in 2008"),
        "election in 2008"
    );
});

test("Tokenises normalised input", () => {
    assert.deepEqual(
        tokenise("Hello, Obama!"),
        ["hello", "obama"]
    );
});

test("Recognises complete words", () => {
    assert.equal(
        containsPhrase("Hi Obama", "hi"),
        true
    );
});

test("Prevents partial word matches", () => {
    assert.equal(
        containsPhrase("American history", "hi"),
        false
    );
});

test("Recognises multi-word phrases", () => {
    assert.equal(
        containsPhrase(
            "Explain the Affordable Care Act",
            "affordable care act"
        ),
        true
    );
});

test("Handles empty input safely", () => {
    assert.deepEqual(tokenise(""), []);
    assert.equal(normaliseText("   "), "");
});

test("Handles non-string input safely", () => {
    assert.equal(normaliseText(null), "");
    assert.equal(normaliseText(undefined), "");
    assert.equal(normaliseText(123), "");
});

test("Preserves the original user message", () => {
    const result = processInput("HELLO Obama!");

    assert.equal(result.original, "HELLO Obama!");
    assert.equal(result.normalised, "hello obama");
});

test("Identifies unique tokens", () => {
    const result = processInput("Hello hello Obama");

    assert.deepEqual(
        result.uniqueTokens,
        ["hello", "obama"]
    );
});

test("Calculates the word count", () => {
    const result = processInput("Tell me about Obama");

    assert.equal(result.wordCount, 4);
});

test("Detects question marks", () => {
    assert.equal(
        processInput("How are you?").hasQuestionMark,
        true
    );

    assert.equal(
        processInput("Hello Obama").hasQuestionMark,
        false
    );
});
