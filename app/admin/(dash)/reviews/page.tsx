import { Suspense } from "react";
import { Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { listReviews } from "@/lib/admin/records";
import { Badge, Card, Empty, Loading, PageHeader } from "@/components/admin/ui";
import { ConfirmSubmit, SubmitButton } from "@/components/admin/form-bits";
import { deleteReviewAction, togglePublishedReview } from "./actions";
import { ReviewForm } from "./review-form";

export const metadata = { title: "Reviews" };

export default function ReviewsPage() {
  return (
    <>
      <PageHeader
        title="Reviews"
        description="Real words from real clients, with their permission. Until one is shown, the site uses the placeholder cards."
      />
      <Suspense fallback={<Loading />}>
        <Reviews />
      </Suspense>
    </>
  );
}

async function Reviews() {
  await requireAdmin();
  const reviews = await listReviews();
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div className="grid gap-4">
        {reviews.length === 0 ? <Empty>No reviews yet.</Empty> : null}
        {reviews.map((review) => (
          <Card key={review.id}>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium">{review.clientName}</p>
              <span aria-label={`${review.rating} out of 5 stars`} className="text-star">
                {"★".repeat(review.rating)}
                <span className="text-rule">{"★".repeat(5 - review.rating)}</span>
              </span>
              {review.published ? <Badge tone="good">On the site</Badge> : <Badge>Hidden</Badge>}
              {review.shareOk ? null : <Badge tone="warn">Client asked not to share</Badge>}
            </div>
            {review.fromGallery ? <p className="mt-1 text-sm text-muted">From the gallery “{review.fromGallery}”</p> : null}
            <p className="mt-3 text-ink-2">“{review.quote}”</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <details className="group mr-auto">
                <summary className="inline-flex min-h-9 cursor-pointer list-none items-center rounded-full px-3 text-sm font-medium text-ink-2 hover:bg-paper-2">Edit</summary>
                <div className="mt-4">
                  <ReviewForm review={review} />
                </div>
              </details>
              {review.shareOk || review.published ? (
                <form action={togglePublishedReview}>
                  <input type="hidden" name="id" value={review.id} />
                  <input type="hidden" name="publish" value={review.published ? "0" : "1"} />
                  <SubmitButton variant="outline" pendingLabel="…" className="min-h-9 px-4 text-sm">
                    {review.published ? "Hide" : "Show on site"}
                  </SubmitButton>
                </form>
              ) : null}
              <form action={deleteReviewAction}>
                <input type="hidden" name="id" value={review.id} />
                <ConfirmSubmit>
                  <Trash2 aria-hidden className="size-4" /> Delete
                </ConfirmSubmit>
              </form>
            </div>
          </Card>
        ))}
      </div>
      <Card title="Add a review">
        <ReviewForm />
      </Card>
    </div>
  );
}
