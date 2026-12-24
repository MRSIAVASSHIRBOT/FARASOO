import { describe, expect, it } from "vitest";
import { engineeringTopics, getEngineeringTopic, type EngineeringTopicId } from "./engineering-topics";

describe("native engineering topic catalogue", () => {
  const ids: EngineeringTopicId[] = ["ai-engineering", "software-engineering", "cybersecurity", "lab"];
  it("publishes four complete topic records with shared metadata", () => {
    expect(Object.keys(engineeringTopics).sort()).toEqual([...ids].sort());
    for (const id of ids) {
      const topic = getEngineeringTopic(id);
      expect(topic?.id).toBe(id);
      expect(topic?.description.length).toBeGreaterThan(30);
      expect(topic?.sections.length).toBeGreaterThan(2);
      expect(topic?.references.length).toBeGreaterThan(0);
    }
  });
  it("keeps the AI and lab pages explicit about proposals versus measured outcomes", () => {
    expect(engineeringTopics["ai-engineering"].statusNote).toContain("هیچ نتیجه‌ای");
    expect(engineeringTopics.lab.statusNote).toContain("پیشنهاد اجرای آزمایش‌اند");
    expect(engineeringTopics.lab.sections[0].cards?.every((card) => card.kicker?.includes("اجرا نشده"))).toBe(true);
  });
  it("keeps defensive security references and scoped practice", () => {
    const security = engineeringTopics.cybersecurity;
    expect(security.lead).toContain("مرزهای اعتماد");
    expect(security.sections.some((section) => section.exercise?.title.includes("هیچ سرویس واقعی"))).toBe(true);
    expect(security.references.some((link) => link.href.includes("owasp.org"))).toBe(true);
  });
  it("returns no page for an unknown topic", () => {
    expect(getEngineeringTopic("unknown")).toBeUndefined();
  });
});
