import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page";
import { BookFromSearch } from "./book-from-search";

export default function BookPage() {
  return (
    <>
      <PageHeader title="Book an appointment" description="Pick an open time slot." />
      <Suspense>
        <BookFromSearch />
      </Suspense>
    </>
  );
}
