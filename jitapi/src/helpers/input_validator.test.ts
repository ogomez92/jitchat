import InputValidator from "./input_validator";

describe("name validation", () => {
  it("rejects a name with 4 characters", () => {
    expect(InputValidator.isNameValid("1234")).toBe(false);
  });

  it("accepts a 5 character name", () => {
    expect(InputValidator.isNameValid("12345")).toBe(true);
  });

  it("accepts a 50 character name (boundary, inclusive)", () => {
    const name = "a".repeat(50);
    expect(InputValidator.isNameValid(name)).toBe(true);
  });

  it("rejects a 51 char name", () => {
    const name = "a".repeat(51);
    expect(InputValidator.isNameValid(name)).toBe(false);
  });

  it("rejects names containing http", () => {
    expect(InputValidator.isNameValid("visit http://evil.example")).toBe(false);
    expect(InputValidator.isNameValid("look httpsy me")).toBe(false);
  });

  it("rejects an empty name", () => {
    expect(InputValidator.isNameValid("")).toBe(false);
  });
});

describe("intro validation", () => {
  it("rejects short intros", () => {
    expect(InputValidator.isIntroValid("1234")).toBe(false);
  });

  it("rejects a 49 character intro (just below min)", () => {
    const intro = "a".repeat(49);
    expect(InputValidator.isIntroValid(intro)).toBe(false);
  });

  it("accepts a 50 character intro (boundary, inclusive)", () => {
    const intro = "a".repeat(50);
    expect(InputValidator.isIntroValid(intro)).toBe(true);
  });

  it("accepts a 1000 character intro (upper boundary)", () => {
    const intro = "a".repeat(1000);
    expect(InputValidator.isIntroValid(intro)).toBe(true);
  });

  it("rejects a 1001 char intro", () => {
    const intro = "a".repeat(1001);
    expect(InputValidator.isIntroValid(intro)).toBe(false);
  });

  it("rejects intros containing http", () => {
    const intro = `${"a".repeat(60)} http://bad.example`;
    expect(InputValidator.isIntroValid(intro)).toBe(false);
  });
});
