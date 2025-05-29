
import PageHeader from "@/components/shared/PageHeader";
import TransactionForm from "@/components/transactions/TransactionForm";

export default function NewTransactionPage() {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader title="Add New Transaction" description="Log your income or expense quickly." />
      <div className="max-w-2xl mx-auto">
        <TransactionForm />
      </div>
    </div>
  );
}

    