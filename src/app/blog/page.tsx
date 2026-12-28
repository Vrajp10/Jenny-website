import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { Reveal } from "@/components/Reveal";
import { blogPosts as fallbackPosts, type BlogPost } from "@/lib/blog";
import type { Database } from "@/lib/supabase/database.types";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Practical tips from Jenny Digital Studio on preparing for wedding shoots, family portraits and newborn sessions.",
  alternates: { canonical: "/blog" },
};

async function fetchPublishedBlogPosts(): Promise<BlogPost[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return fallbackPosts;

  try {
    const supabase = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await supabase
      .from("blog_posts")
      .select("slug, title, excerpt, category")
      .eq("is_published", true)
      .order("published_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return fallbackPosts;
    }

    return data;
  } catch {
    return fallbackPosts;
  }
}

export default async function BlogPage() {
  const posts = await fetchPublishedBlogPosts();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="animate-studio-rise font-heading text-4xl font-bold tracking-tight text-navy">
          Blog
        </h1>
        <p
          style={{ animationDelay: "90ms" }}
          className="animate-studio-rise mt-3 text-lg leading-relaxed text-muted"
        >
          Short guides to help you prepare for your shoot day.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post, index) => (
          <Reveal key={post.slug} delay={index * 90} className="h-full">
            <article className="studio-card flex h-full flex-col rounded-xl border border-border-soft border-t-4 border-t-brand-sky bg-surface p-6">
              <p className="text-xs font-semibold tracking-wide text-brand-blue uppercase">
                {post.category}
              </p>
              <h2 className="mt-2 font-heading text-xl font-semibold text-navy">
                {post.title}
              </h2>
              <p className="mt-3 flex-1 text-base leading-relaxed text-ink">
                {post.excerpt}
              </p>
            </article>
          </Reveal>
        ))}
      </div>

      <Reveal delay={140}>
        <div className="mt-12 rounded-xl border border-border-soft bg-ice p-6 sm:flex sm:items-center sm:justify-between sm:p-8">
          <p className="text-base font-medium text-navy">
            Planning a shoot in Vadodara? Reach out with your date and event
            details.
          </p>
          <Link
            href="/contact"
            className="studio-btn mt-4 inline-flex items-center justify-center rounded-md bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy sm:mt-0"
          >
            Send an enquiry
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
