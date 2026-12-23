import type { Route } from "./+types/ai-engineering";
import { EngineeringTopicPage } from "../components/engineering-topic-page";
import { getEngineeringTopic } from "../lib/engineering-topics";
import { createSocialMetadata } from "../lib/seo";

const topic = getEngineeringTopic("ai-engineering");
if (!topic) throw new Error("Engineering topic is not configured.");

export const meta: Route.MetaFunction = ({ location }) => [
  { title: "مهندسی هوش مصنوعی | فراسو" },
  { name: "description", content: topic.description },
  ...createSocialMetadata("مهندسی هوش مصنوعی | فراسو", topic.description, location.pathname),
];

export default function TopicRoute() {
  return <EngineeringTopicPage topic={topic} />;
}
