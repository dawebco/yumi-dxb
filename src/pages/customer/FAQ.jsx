export default function FAQ() {
  const faqs = [
    {
      question: "How long does shipping take?",
      answer:
        "Orders are typically processed within 1–2 business days and delivered within 5–7 business days.",
    },
    {
      question: "Can I return my order?",
      answer:
        "Yes. Returns are accepted within 7 days of delivery if the item is unused and in its original condition.",
    },
    {
      question: "How can I track my order?",
      answer:
        "You can track your order anytime from your Order History page after logging into your account.",
    },
    {
      question: "Do you offer Cash on Delivery?",
      answer:
        "Currently, we only support secure prepaid online payments (UPI, Cards, NetBanking).",
    },
  ];

  return (
    <main className="bg-[#FAF8F5] pt-12 sm:pt-16 pb-16 sm:pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <h1 className="text-3xl sm:text-5xl font-editorial font-bold text-[#2E2A27] mb-4">
          Frequently Asked Questions
        </h1>

        <p className="text-sm sm:text-base text-[#6A625B] mb-10 sm:mb-12">
          Find answers to the most common questions about shopping with YUMI.
        </p>

        <div className="space-y-5">
          {faqs.map((faq) => (
            <div
              key={faq.question}
              className="bg-white rounded-2xl border border-[#ECE8E3] p-6 shadow-sm"
            >
              <h2 className="text-lg sm:text-xl font-semibold text-[#2E2A27]">
                {faq.question}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#6A625B] leading-7">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
