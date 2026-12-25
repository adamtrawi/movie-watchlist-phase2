import { useState } from "react";
import api, { getErrorMessage } from "../api/api";
import { useAuth } from "../context/useAuth";

function Contact() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post("/contact", {
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim() || "General Inquiry",
        message: message.trim(),
      });

      setSuccess(
        data.notification?.sent
          ? `${data.message} A confirmation email has been sent.`
          : data.message
      );
      setSubject("");
      setMessage("");
    } catch (err) {
      setError(getErrorMessage(err, "Could not submit your message."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <h1>Contact Us</h1>
      <p>
        Have a suggestion or issue? Send a message directly to our admin team.
      </p>

      <form className="card form" onSubmit={handleSubmit}>
        <label htmlFor="contact-name">Name</label>
        <input
          id="contact-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={submitting}
          required
        />

        <label htmlFor="contact-email">Email</label>
        <input
          id="contact-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={submitting}
          required
        />

        <label htmlFor="contact-subject">Subject</label>
        <input
          id="contact-subject"
          type="text"
          placeholder="e.g., Feature suggestion"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          disabled={submitting}
        />

        <label htmlFor="contact-message">Message</label>
        <textarea
          id="contact-message"
          rows="5"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={submitting}
          required
        />

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className="success" role="status">
            {success}
          </p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? "Sending..." : "Send Message"}
        </button>
      </form>
    </section>
  );
}

export default Contact;
