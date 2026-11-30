import { useState } from "react";
import {
  FiPhone,
  FiMapPin,
  FiInstagram,
  FiMail,
  FiStar,
  FiCheckCircle,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { sendContactMessage } from "../../firebase/contactService";
import { addReview } from "../../firebase/reviewService";
import { useAuth } from "../../context/AuthContext";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact() {
  const { user } = useAuth();
  const [messageSent, setMessageSent] = useState(false);
  const [reviewSent, setReviewSent] = useState(false);
  const [submittingMessage, setSubmittingMessage] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  const [messageForm, setMessageForm] = useState({
    name: user?.displayName || "",
    email: user?.email || "",
    phone: "",
    message: "",
  });
  const [messageErrors, setMessageErrors] = useState({});

  const [feedbackForm, setFeedbackForm] = useState({
    name: user?.displayName || "",
    email: user?.email || "",
    reference: "",
    category: "Shopping Experience",
    rating: 5,
    review: "",
  });
  const [feedbackErrors, setFeedbackErrors] = useState({});

  const handleMessageChange = (e) => {
    const { name, value } = e.target;
    setMessageForm((prev) => ({ ...prev, [name]: value }));
    if (messageErrors[name]) {
      setMessageErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleFeedbackChange = (e) => {
    const { name, value } = e.target;
    setFeedbackForm((prev) => ({ ...prev, [name]: value }));
    if (feedbackErrors[name]) {
      setFeedbackErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleMessageSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!messageForm.name.trim()) errs.name = "Please enter your full name.";
    if (!messageForm.email.trim()) {
      errs.email = "Please enter your email address.";
    } else if (!EMAIL_RE.test(messageForm.email.trim())) {
      errs.email = "Please enter a valid email address.";
    }
    if (!messageForm.message.trim()) errs.message = "Please enter your message.";

    if (Object.keys(errs).length > 0) {
      setMessageErrors(errs);
      return;
    }

    setSubmittingMessage(true);
    try {
      await sendContactMessage(messageForm);
      setMessageSent(true);
      setMessageForm({ name: "", email: "", phone: "", message: "" });
      setMessageErrors({});
      setTimeout(() => setMessageSent(false), 5000);
    } catch (err) {
      console.error(err);
      setMessageErrors({ submit: "Failed to send message. Please try again." });
    } finally {
      setSubmittingMessage(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!feedbackForm.name.trim()) errs.name = "Please enter your name.";
    if (feedbackForm.email.trim() && !EMAIL_RE.test(feedbackForm.email.trim())) {
      errs.email = "Please enter a valid email address.";
    }
    if (!feedbackForm.review.trim()) {
      errs.review = "Please share your feedback or review.";
    }

    if (Object.keys(errs).length > 0) {
      setFeedbackErrors(errs);
      return;
    }

    setSubmittingReview(true);
    try {
      await addReview({
        userId: user?.uid || "guest",
        userName: feedbackForm.name.trim(),
        userEmail: feedbackForm.email.trim(),
        orderReference: feedbackForm.reference.trim(),
        feedbackCategory: feedbackForm.category,
        rating: feedbackForm.rating,
        review: feedbackForm.review.trim(),
        source: "contact_page",
      });
      setReviewSent(true);
      setFeedbackForm({
        name: "",
        email: "",
        reference: "",
        category: "Shopping Experience",
        rating: 5,
        review: "",
      });
      setFeedbackErrors({});
      setTimeout(() => setReviewSent(false), 5000);
    } catch (err) {
      console.error(err);
      setFeedbackErrors({ submit: "Failed to submit feedback. Please try again." });
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <main className="bg-[#FAF8F5] min-h-screen pt-20 sm:pt-24 pb-16 sm:pb-24 overflow-x-hidden">
      {/* Hero Header */}
      <section className="text-center pt-8 pb-10 sm:pb-12 px-4 sm:px-6">
        <p className="uppercase tracking-[0.25em] text-xs text-[#7E222A] font-semibold">
          Customer Care & Community
        </p>

        <h1 className="mt-3 text-4xl sm:text-6xl font-editorial font-bold text-[#2E2A27]">
          Contact Us
        </h1>

        <p className="max-w-2xl mx-auto mt-4 text-[#6A625B] text-sm sm:text-lg leading-relaxed font-light">
          We are here to help. Reach our customer care team or share your thoughts to help us continually elevate your experience.
        </p>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Section 1: Contact Us (2 Equal-Height Columns) */}
        <section aria-labelledby="contact-section-heading">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 items-stretch">
            {/* Left: Send us a Message */}
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-10 lg:p-12 border border-[#ECE8E3] shadow-sm h-full flex flex-col">
              <div className="mb-8">
                <h2
                  id="contact-section-heading"
                  className="text-2xl sm:text-3xl font-editorial font-bold text-[#2E2A27]"
                >
                  Send us a Message
                </h2>
                <p className="text-neutral-500 text-xs sm:text-sm mt-1">
                  Have an inquiry about sizing, orders, or custom requests? Let us know below.
                </p>
              </div>

              <form noValidate onSubmit={handleMessageSubmit} className="space-y-5 flex-1 flex flex-col">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1.5 font-medium">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={messageForm.name}
                    onChange={handleMessageChange}
                    placeholder="e.g. Ayesha Khan"
                    className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition ${
                      messageErrors.name
                        ? "border-red-500 focus:border-red-600"
                        : "border-[#E5DED7] focus:border-[#7E222A]"
                    }`}
                  />
                  {messageErrors.name && (
                    <p className="text-xs text-red-600 mt-1.5">{messageErrors.name}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1.5 font-medium">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={messageForm.email}
                      onChange={handleMessageChange}
                      placeholder="your@email.com"
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition ${
                        messageErrors.email
                          ? "border-red-500 focus:border-red-600"
                          : "border-[#E5DED7] focus:border-[#7E222A]"
                      }`}
                    />
                    {messageErrors.email && (
                      <p className="text-xs text-red-600 mt-1.5">{messageErrors.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1.5 font-medium">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={messageForm.phone}
                      onChange={handleMessageChange}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-[#E5DED7] px-4 py-3 text-sm outline-none focus:border-[#7E222A]"
                    />
                  </div>
                </div>

                <div className="flex-1 flex flex-col">
                  <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1.5 font-medium">
                    Your Message *
                  </label>
                  <textarea
                    rows="5"
                    name="message"
                    value={messageForm.message}
                    onChange={handleMessageChange}
                    placeholder="How can we assist you today?"
                    className={`w-full flex-1 rounded-xl border px-4 py-3 text-sm outline-none resize-none transition ${
                      messageErrors.message
                        ? "border-red-500 focus:border-red-600"
                        : "border-[#E5DED7] focus:border-[#7E222A]"
                    }`}
                  />
                  {messageErrors.message && (
                    <p className="text-xs text-red-600 mt-1.5">{messageErrors.message}</p>
                  )}
                </div>

                {messageErrors.submit && (
                  <p className="text-xs text-red-600">{messageErrors.submit}</p>
                )}

                {messageSent && (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-xs sm:text-sm font-medium">
                    <FiCheckCircle className="text-lg flex-shrink-0" />
                    <span>Thank you! Your message has been received. Our team will get back to you shortly.</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingMessage}
                  className="w-full min-h-[44px] bg-black text-white py-3.5 rounded-full text-xs uppercase tracking-[0.2em] font-medium hover:bg-neutral-800 transition disabled:opacity-50"
                >
                  {submittingMessage ? "Sending..." : "Send Message"}
                </button>
              </form>
            </div>

            {/* Right: Customer Care */}
            <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-10 lg:p-12 border border-[#ECE8E3] shadow-sm h-full flex flex-col justify-between gap-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-editorial font-bold text-[#2E2A27]">
                  Customer Care
                </h2>
                <p className="mt-2 text-[#6A625B] text-sm leading-relaxed font-light">
                  Direct lines for order tracking, size advice, or assistance:
                </p>

                <div className="mt-8 space-y-5">
                  <div className="flex items-start gap-4 p-4 rounded-2xl bg-[#FAF8F5] border border-neutral-200/80">
                    <div className="w-10 h-10 rounded-full bg-[#7E222A] text-white flex items-center justify-center flex-shrink-0">
                      <FiPhone size={18} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs uppercase tracking-wider text-neutral-500 font-semibold">
                        Customer Care Hotline
                      </h3>
                      <a
                        href="tel:+917349558926"
                        className="text-base sm:text-lg font-bold text-neutral-900 hover:text-[#7E222A] transition block mt-0.5"
                      >
                        +91 73495 58926
                      </a>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        Available Mon–Sat: 9:00 AM – 8:00 PM IST
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/60">
                    <div className="w-10 h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center flex-shrink-0">
                      <FaWhatsapp size={20} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs uppercase tracking-wider text-emerald-800 font-semibold">
                        WhatsApp Chat
                      </h3>
                      <a
                        href="https://wa.me/917349558926?text=Hi%20YUMI%20team,%20I%20have%20an%20inquiry%20regarding..."
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-base font-bold text-emerald-950 hover:underline block mt-0.5"
                      >
                        +91 73495 58926 ↗
                      </a>
                      <p className="text-[11px] text-emerald-700 mt-0.5">
                        Instant chat for quick questions & orders
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-6 border-t border-neutral-100 text-sm text-[#6A625B]">
                <div className="flex items-center gap-3">
                  <FiPhone className="text-neutral-400 shrink-0" />
                  <span>Head Office: +91 95913 08536</span>
                </div>

                <div className="flex items-center gap-3 min-w-0">
                  <FiMail className="text-neutral-400 shrink-0" />
                  <a
                    href="mailto:care.yumidxb@gmail.com"
                    className="hover:text-black transition truncate"
                  >
                    care.yumidxb@gmail.com
                  </a>
                </div>

                <div className="flex items-center gap-3">
                  <FiInstagram className="text-neutral-400 shrink-0" />
                  <a
                    href="https://www.instagram.com/yumi_dxb"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#7E222A] transition"
                  >
                    @yumi_dxb on Instagram
                  </a>
                </div>

                <div className="flex items-start gap-3">
                  <FiMapPin className="text-neutral-400 mt-1 shrink-0" />
                  <span>Mangaluru, Karnataka, India</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Horizontal Divider */}
        <hr className="border-neutral-200 my-12 sm:my-16" />

        {/* Section 2: Review Us / Share Your Feedback */}
        <section aria-labelledby="review-section-heading">
          <div className="bg-white rounded-3xl p-6 sm:p-10 lg:p-12 border border-[#ECE8E3] shadow-sm">
            <div className="mb-8 max-w-2xl">
              <p className="uppercase tracking-[0.25em] text-xs text-[#7E222A] font-semibold">
                Your Feedback Matters
              </p>
              <h2
                id="review-section-heading"
                className="mt-2 text-2xl sm:text-3xl font-editorial font-bold text-[#2E2A27]"
              >
                Review Us / Share Your Feedback
              </h2>
              <p className="text-neutral-500 text-xs sm:text-sm mt-1">
                Your voice shapes our collections. Rate your experience and share your honest thoughts.
              </p>
            </div>

            <form noValidate onSubmit={handleFeedbackSubmit} className="space-y-5">
              {/* Rating Selector */}
              <div>
                <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-2 font-medium">
                  Overall Rating *
                </label>
                <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setFeedbackForm((prev) => ({ ...prev, rating: star }))}
                      className="w-11 h-11 flex items-center justify-center hover:scale-110 transition"
                      aria-label={`Rate ${star} stars`}
                    >
                      <FiStar
                        className={`text-2xl sm:text-3xl ${
                          star <= feedbackForm.rating
                            ? "fill-[#C8A26A] text-[#C8A26A]"
                            : "text-neutral-300"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-semibold text-neutral-700">
                    {feedbackForm.rating} / 5 Stars
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1.5 font-medium">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={feedbackForm.name}
                    onChange={handleFeedbackChange}
                    placeholder="Your name"
                    className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition ${
                      feedbackErrors.name
                        ? "border-red-500 focus:border-red-600"
                        : "border-[#E5DED7] focus:border-[#7E222A]"
                    }`}
                  />
                  {feedbackErrors.name && (
                    <p className="text-xs text-red-600 mt-1.5">{feedbackErrors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1.5 font-medium">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={feedbackForm.email}
                    onChange={handleFeedbackChange}
                    placeholder="your@email.com"
                    className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition ${
                      feedbackErrors.email
                        ? "border-red-500 focus:border-red-600"
                        : "border-[#E5DED7] focus:border-[#7E222A]"
                    }`}
                  />
                  {feedbackErrors.email && (
                    <p className="text-xs text-red-600 mt-1.5">{feedbackErrors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1.5 font-medium">
                    Feedback Type
                  </label>
                  <select
                    name="category"
                    value={feedbackForm.category}
                    onChange={handleFeedbackChange}
                    className="w-full rounded-xl border border-[#E5DED7] px-4 py-3 text-sm outline-none bg-white focus:border-[#7E222A]"
                  >
                    <option value="Shopping Experience">Shopping Experience</option>
                    <option value="Product Quality & Fabric">Product Quality & Fabric</option>
                    <option value="Sizing & Fit">Sizing & Fit</option>
                    <option value="Delivery & Packaging">Delivery & Packaging</option>
                    <option value="Customer Care">Customer Care</option>
                    <option value="General Suggestion">General Suggestion</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1.5 font-medium">
                    Order / Product Ref (Optional)
                  </label>
                  <input
                    type="text"
                    name="reference"
                    value={feedbackForm.reference}
                    onChange={handleFeedbackChange}
                    placeholder="e.g. #ORD123 or Silk Kaftan"
                    className="w-full rounded-xl border border-[#E5DED7] px-4 py-3 text-sm outline-none focus:border-[#7E222A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1.5 font-medium">
                  Your Review / Thoughts *
                </label>
                <textarea
                  rows="4"
                  name="review"
                  value={feedbackForm.review}
                  onChange={handleFeedbackChange}
                  placeholder="Tell us what you loved or how we can improve..."
                  className={`w-full rounded-xl border px-4 py-3 text-sm outline-none resize-none transition ${
                    feedbackErrors.review
                      ? "border-red-500 focus:border-red-600"
                      : "border-[#E5DED7] focus:border-[#7E222A]"
                  }`}
                />
                {feedbackErrors.review && (
                  <p className="text-xs text-red-600 mt-1.5">{feedbackErrors.review}</p>
                )}
              </div>

              {feedbackErrors.submit && (
                <p className="text-xs text-red-600">{feedbackErrors.submit}</p>
              )}

              {reviewSent && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-xs sm:text-sm font-medium">
                  <FiCheckCircle className="text-lg flex-shrink-0" />
                  <span>Thank you! Your feedback has been submitted to the YUMI curation team.</span>
                </div>
              )}

              <div className="sm:flex sm:justify-end">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full sm:w-auto min-h-[44px] px-10 bg-black text-white py-3.5 rounded-full text-xs uppercase tracking-[0.2em] font-medium hover:bg-neutral-800 transition disabled:opacity-50"
                >
                  {submittingReview ? "Submitting..." : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
