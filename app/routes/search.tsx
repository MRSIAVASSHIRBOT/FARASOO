import { Link } from "react-router";
import type { Route } from "./+types/search";
import { cloudflareContext } from "../lib/cloudflare-context";
import { normalizePublicSearchQuery, searchPublicContent } from "../lib/search-repository";
import "./search.css";

export async function loader({ request, context }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const rawQuery = url.searchParams.get("q") ?? "";
  const query = normalizePublicSearchQuery(rawQuery);
  const submitted = rawQuery.trim().length > 0;
  const tooLong = Array.from(rawQuery.trim()).length > 80;
  const tooShort = submitted && !tooLong && !query;
  const { env } = context.get(cloudflareContext);
  const results = query && env.DB
    ? await searchPublicContent(env.DB, query, 30)
    : [];

  return {
    query,
    submitted,
    tooLong,
    tooShort,
    databaseAvailable: Boolean(env.DB),
    results,
  };
}

export const meta: Route.MetaFunction = () => [
  { title: "جست‌وجو | فراسو" },
  { name: "description", content: "جست‌وجو در مقاله‌ها، مسیرهای آموزشی و درس‌های منتشرشدهٔ فراسو." },
  { name: "robots", content: "noindex,follow" },
];

export default function SearchPage({ loaderData }: Route.ComponentProps) {
  const { query, submitted, tooLong, tooShort, databaseAvailable, results } = loaderData;

  return (
    <div className="page-wrap search-page">
      <section className="page-hero search-hero">
        <span className="eyebrow">FRASO / PUBLIC SEARCH</span>
        <h1>دنبال چه چیزی<br /><em>می‌گردی؟</em></h1>
        <p className="page-lead">
          در مقاله‌ها، مسیرهای یادگیری و درس‌هایی که برای انتشار تأیید شده‌اند جست‌وجو کن.
          پیش‌نویس‌ها و محتوای خصوصی در نتایج نمایش داده نمی‌شوند.
        </p>

        <form className="public-search-form" action="/search" method="get" role="search">
          <label htmlFor="public-search-query">عبارت مورد جست‌وجو</label>
          <div className="public-search-controls">
            <input
              id="public-search-query"
              className="public-search-input"
              type="search"
              name="q"
              minLength={2}
              maxLength={80}
              defaultValue={query}
              placeholder="مثلاً Python، شبکه یا یادگیری ماشین"
              autoComplete="off"
            />
            <button type="submit" className="button button-primary">جست‌وجو <span aria-hidden="true">↗</span></button>
          </div>
          <p className="search-help">حداقل ۲ و حداکثر ۸۰ نویسه؛ جست‌وجو فقط در محتوای عمومی انجام می‌شود.</p>
        </form>
      </section>

      <section className="search-results-section" aria-live="polite">
        {!submitted && (
          <div className="editorial-card search-empty-state">
            <span className="eyebrow">SEARCH THE KNOWLEDGE</span>
            <h2>یک موضوع را وارد کن.</h2>
            <p>نتایج شامل مقاله‌ها، مسیرهای آموزشی و درس‌های منتشرشده خواهد بود.</p>
          </div>
        )}

        {tooLong && (
          <div className="editorial-card search-empty-state" role="alert">
            <h2>عبارت جست‌وجو طولانی است.</h2>
            <p>عبارت را به حداکثر ۸۰ نویسه کاهش بده.</p>
          </div>
        )}

        {tooShort && (
          <div className="editorial-card search-empty-state" role="alert">
            <h2>عبارت کوتاه است.</h2>
            <p>برای جست‌وجو دست‌کم دو نویسه وارد کن.</p>
          </div>
        )}

        {submitted && query && !databaseAvailable && (
          <div className="editorial-card search-empty-state" role="status">
            <h2>جست‌وجو فعلاً در دسترس نیست.</h2>
            <p>پایگاه محتوای این محیط به جست‌وجو متصل نشده است.</p>
          </div>
        )}

        {query && databaseAvailable && (
          <>
            <div className="search-results-heading">
              <div>
                <span className="eyebrow">SEARCH RESULTS</span>
                <h2>نتایج برای «{query}»</h2>
              </div>
              <span className="search-result-count">{results.length.toLocaleString("fa-IR")} نتیجه</span>
            </div>

            {results.length > 0 ? (
              <div className="public-search-results">
                {results.map((result) => (
                  <article className="public-search-result" key={result.kind + ":" + result.href}>
                    <span className="search-result-kind">{result.label}</span>
                    <h3><Link to={result.href}>{result.title}</Link></h3>
                    <p>{result.summary}</p>
                    <Link className="search-result-link" to={result.href}>مشاهدهٔ محتوا <span aria-hidden="true">↗</span></Link>
                  </article>
                ))}
              </div>
            ) : (
              <div className="editorial-card search-empty-state">
                <h2>نتیجه‌ای پیدا نشد.</h2>
                <p>عبارت دیگری امتحان کن یا جست‌وجو را کوتاه‌تر بنویس.</p>
              </div>
            )}
          </>
        )}
      </section>
      <div className="search-back-link"><Link to="/academy">دیدن مسیرهای یادگیری</Link><span>·</span><Link to="/news">رفتن به تحریریه</Link></div>
    </div>
  );
}
