import type { Route } from "./+types/lab";
import { EngineeringTopicPage } from "../components/engineering-topic-page";
import { getEngineeringTopic } from "../lib/engineering-topics";
import { createSocialMetadata } from "../lib/seo";

const topic = getEngineeringTopic("lab");
if (!topic) throw new Error("Engineering topic is not configured.");

export const meta: Route.MetaFunction = ({ location }) => [
  { title: "آزمایشگاه فنی | فراسو" },
  { name: "description", content: topic.description },
  ...createSocialMetadata("آزمایشگاه فنی | فراسو", topic.description, location.pathname),
];

export default function TopicRoute() {
  return <EngineeringTopicPage topic={topic} />;
}
