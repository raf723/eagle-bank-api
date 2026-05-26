describe("Jest setup", () => {
  it("runs TypeScript tests", () => {
    const add = (a: number, b: number): number => a + b;
    expect(add(1, 2)).toBe(3);
  });
});
