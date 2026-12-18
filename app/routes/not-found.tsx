import { isRouteErrorResponse, Link } from "react-router";
import type { Route } from "./+types/not-found";

export function loader() {
  throw new Response("Not Found", {
    status: 404,
    statusText: "Not Found",
  });
}

export const meta: Route.MetaFunction = () => [{ title: "صفحه پیدا نشد | فراسو" }];

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFound />;
  }

  throw error;
}

export default function NotFound() {
  return <section className="not-found-page"><span className="not-found-code">404</span><span className="eyebrow">THE PATH ENDS HERE</span><h1>این مسیر به جایی نمی‌رسد.</h1><p>آدرس صفحه تغییر کرده یا وجود ندارد. از صفحهٔ اصلی دوباره مسیرت را پیدا کن.</p><Link to="/" className="button button-primary">بازگشت به خانه <span>↗</span></Link></section>;
}
