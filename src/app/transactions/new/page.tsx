import PageHeader from "@/components/shared/PageHeader";
import TransactionForm from "@/components/transactions/TransactionForm";

export default function NewTransactionPage() {
  return (
    <div className="container mx-auto space-y-6">
      <PageHeader title="Add New Transaction" description="Log your income or expense quickly." />
      <div className="max-w-2xl mx-auto">
        <TransactionForm />
      </div>
    </div>
  );
}
