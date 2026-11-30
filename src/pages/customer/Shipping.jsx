export default function Shipping() {
  return (
    <main className="bg-[#FAF8F5] pt-12 sm:pt-16 pb-16 sm:pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-3xl border border-[#ECE8E3] shadow-sm p-6 sm:p-10">
          <h1 className="text-3xl sm:text-5xl font-editorial font-bold text-[#2E2A27] mb-6 sm:mb-8">
            Shipping Policy
          </h1>

          <div className="space-y-5 text-sm sm:text-base text-[#6A625B] leading-7 sm:leading-8">
            <p>
              Orders are processed within 1–2 business days after payment confirmation.
            </p>
            <p>
              Delivery usually takes 5–7 business days depending on your location.
            </p>
            <p>
              Once your order is shipped, tracking details will be available in your account.
            </p>
            <p>
              Shipping charges, if applicable, will be displayed during checkout.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
