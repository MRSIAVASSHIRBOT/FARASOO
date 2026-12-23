import type { Route } from "./+types/software-engineering";
import { EngineeringTopicPage } from "../components/engineering-topic-page";
import { getEngineeringTopic } from "../lib/engineering-topics";
import { createSocialMetadata } from "../lib/seo";

const topic = getEngineeringTopic("software-engineering");
if (!topic) throw new Error("Engineering topic is not configured.");

export const meta: Route.MetaFunction = ({ location }) => [
  { title: "مهندسی نرم‌افزار | فراسو" },
  { name: "description", content: topic.description },
  ...createSocialMetadata("مهندسی نرم‌افزار | فراسو", topic.description, location.pathname),
];

export default function TopicRoute() {
  return <EngineeringTopicPage topic={topic} />;
}
