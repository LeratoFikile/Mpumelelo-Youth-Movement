
import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  CalendarDays,
  Plus,
  Pencil,
  Trash2,
  LogOut,
  ArrowLeft,
  ImagePlus,
  X
} from 'lucide-react';
import './Admin.css';

const API_URL = 'http://localhost:5044/api';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const emptyEvent = {
  title: '',
  description: '',
  eventDate: '',
  location: ''
};

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...options.headers
    }
  });

  if (response.status === 204) return null;

  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired. Please log in again.');
    }

    throw new Error(
      data.message ||
      data.title ||
      `Request failed (${response.status}).`
    );
  }

  return data;
}

function formatEventDate(date) {
  return new Date(date).toLocaleString('en-ZA', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

function toDateTimeLocal(date) {
  const value = new Date(date);
  const offset = value.getTimezoneOffset() * 60000;

  return new Date(value.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

export default function Admin() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('');

  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  const [eventForm, setEventForm] = useState(emptyEvent);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [existingImageId, setExistingImageId] = useState(null);

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview('');
      return;
    }

    const previewUrl = URL.createObjectURL(selectedImage);
    setImagePreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImage]);

  async function checkSession() {
    setCheckingSession(true);

    try {
      const data = await apiRequest('/auth/session');

      setAuthenticated(true);
      setAdminEmail(data.email || '');
      await loadEvents();
    } catch {
      setAuthenticated(false);
    } finally {
      setCheckingSession(false);
    }
  }

  async function loadEvents() {
    setLoadingEvents(true);

    try {
      const data = await apiRequest('/events/admin');
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingEvents(false);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    setError('');
    setFeedback('');

    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      setAuthenticated(true);
      setAdminEmail(data.email || email);
      setPassword('');
      setFeedback('Welcome back. You are now logged in.');

      await loadEvents();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Clear the local dashboard even if the session has expired.
    }

    setAuthenticated(false);
    setAdminEmail('');
    setEvents([]);
    setShowForm(false);
    setSelectedImage(null);
    setExistingImageId(null);
    setError('');
    setFeedback('');
  }

  function resetImageSelection() {
    setSelectedImage(null);
    setExistingImageId(null);
  }

  function startNewEvent() {
    setEditingId(null);
    setEventForm(emptyEvent);
    resetImageSelection();
    setShowForm(true);
    setError('');
    setFeedback('');
  }

  function startEditing(event) {
    setEditingId(event.id);

    setEventForm({
      title: event.title,
      description: event.description,
      eventDate: toDateTimeLocal(event.eventDate),
      location: event.location || ''
    });

    setSelectedImage(null);
    setExistingImageId(event.hasCoverImage ? event.id : null);
    setShowForm(true);
    setError('');
    setFeedback('');
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setEventForm(emptyEvent);
    resetImageSelection();
    setError('');
  }

  function updateField(field, value) {
    setEventForm(previous => ({
      ...previous,
      [field]: value
    }));
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError('');
    setFeedback('');

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Please select a JPEG, PNG or WebP image.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError('The image must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }

    setSelectedImage(file);
    event.target.value = '';
  }

  async function uploadCoverImage(eventId) {
    if (!selectedImage) return;

    const formData = new FormData();
    formData.append('file', selectedImage);

    await apiRequest(`/events/${eventId}/cover-image`, {
      method: 'POST',
      body: formData
    });
  }

  async function handleSaveEvent(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setFeedback('');

    try {
      const payload = {
        title: eventForm.title.trim(),
        description: eventForm.description.trim(),
        eventDate: new Date(eventForm.eventDate).toISOString(),
        location: eventForm.location.trim() || null
      };

      const endpoint = editingId
        ? `/events/${editingId}`
        : '/events';

      const savedEvent = await apiRequest(endpoint, {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });

      const eventId = editingId || savedEvent.id;

      if (selectedImage) {
        await uploadCoverImage(eventId);
      }

      setFeedback(
        selectedImage
          ? 'Event and cover image saved successfully.'
          : editingId
            ? 'Event updated successfully.'
            : 'Event created successfully. It is currently unpublished.'
      );

      setShowForm(false);
      setEditingId(null);
      setEventForm(emptyEvent);
      resetImageSelection();

      await loadEvents();
    } catch (err) {
      setError(
        selectedImage
          ? `The event may have been saved, but the image upload failed: ${err.message}`
          : err.message
      );

      await loadEvents();
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(event) {
    setError('');
    setFeedback('');

    try {
      const published = !event.isPublished;

      await apiRequest(
        `/events/${event.id}/publish?published=${published}`,
        { method: 'PATCH' }
      );

      setFeedback(
        published
          ? 'Event published successfully.'
          : 'Event unpublished successfully.'
      );

      await loadEvents();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteEvent(event) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${event.title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setError('');
    setFeedback('');

    try {
      await apiRequest(`/events/${event.id}`, {
        method: 'DELETE'
      });

      setFeedback('Event deleted successfully.');
      await loadEvents();
    } catch (err) {
      setError(err.message);
    }
  }

  if (checkingSession) {
    return (
      <div className="admin-login-layout">
        <div className="admin-loading">
          Checking administrator session...
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="admin-login-layout">
        <div className="admin-login-card">
          <div className="admin-login-brand">
            <div className="admin-brand-icon">
              <ShieldCheck size={30} />
            </div>

            <h1>Mpumelelo Admin</h1>
            <p>Sign in to manage the youth centre website.</p>
          </div>

          {error && (
            <div className="admin-feedback error" role="alert">
              {error}
            </div>
          )}

          <form className="admin-form" onSubmit={handleLogin}>
            <div className="admin-field">
              <label htmlFor="admin-email">Email address</label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder="Enter administrator email"
                autoComplete="username"
                required
              />
            </div>

            <div className="admin-field">
              <label htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={event => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </div>

            <button className="admin-primary-button" type="submit">
              Sign in to dashboard
            </button>
          </form>

          <a href="/" className="admin-back-link">
            <ArrowLeft size={14} /> Back to website
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <ShieldCheck size={23} />
          </div>

          <div>
            <strong>Mpumelelo</strong>
            <small>ADMINISTRATION</small>
          </div>
        </div>

        <div className="admin-topbar-actions">
          <a href="/">View website</a>

          <button type="button" onClick={handleLogout}>
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-heading">
          <h1>Welcome back!</h1>
          <p>
            Manage your centre's website and keep its information up to date.
          </p>

          {adminEmail && <p>Signed in as {adminEmail}</p>}
        </div>

        {feedback && (
          <div className="admin-feedback" role="status">
            {feedback}
          </div>
        )}

        {error && (
          <div className="admin-feedback error" role="alert">
            {error}
          </div>
        )}

        <div className="admin-tabs">
          <button className="admin-tab active" type="button">
            <CalendarDays size={15} /> Events
          </button>
        </div>

        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2>Manage events</h2>

            {!showForm && (
              <button
                type="button"
                className="admin-primary-button"
                onClick={startNewEvent}
              >
                <Plus size={16} /> Add event
              </button>
            )}
          </div>

          {showForm && (
            <form className="admin-form" onSubmit={handleSaveEvent}>
              <h3>{editingId ? 'Edit event' : 'Create a new event'}</h3>

              <div className="admin-field">
                <label htmlFor="event-title">Event title</label>
                <input
                  id="event-title"
                  type="text"
                  value={eventForm.title}
                  onChange={event => updateField('title', event.target.value)}
                  maxLength={150}
                  minLength={3}
                  required
                />
              </div>

              <div className="admin-field">
                <label htmlFor="event-description">Description</label>
                <textarea
                  id="event-description"
                  value={eventForm.description}
                  onChange={event =>
                    updateField('description', event.target.value)
                  }
                  maxLength={3000}
                  minLength={10}
                  required
                />
              </div>

              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor="event-date">Date and time</label>
                  <input
                    id="event-date"
                    type="datetime-local"
                    value={eventForm.eventDate}
                    onChange={event =>
                      updateField('eventDate', event.target.value)
                    }
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="event-location">Location</label>
                  <input
                    id="event-location"
                    type="text"
                    value={eventForm.location}
                    onChange={event =>
                      updateField('location', event.target.value)
                    }
                    maxLength={200}
                    placeholder="Event location"
                  />
                </div>
              </div>

              <div className="admin-field">
                <label htmlFor="event-cover-image">
                  Event cover image
                </label>

                <input
                  id="event-cover-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                />

                <small>
                  JPEG, PNG or WebP. Maximum file size: 5 MB.
                </small>
              </div>

              {imagePreview ? (
                <div className="admin-image-preview">
                  <img src={imagePreview} alt="Selected event cover preview" />

                  <button
                    type="button"
                    className="admin-action-button danger"
                    onClick={() => setSelectedImage(null)}
                  >
                    <X size={14} /> Remove selection
                  </button>
                </div>
              ) : existingImageId ? (
                <div className="admin-image-preview">
                  <img
                    src={`${API_URL}/events/${existingImageId}/cover-image`}
                    alt="Current event cover"
                  />
                  <small>
                    Select another image above to replace this cover.
                  </small>
                </div>
              ) : (
                <div className="admin-image-placeholder">
                  <ImagePlus size={24} />
                  <span>No cover image selected</span>
                </div>
              )}

              <div className="admin-event-actions">
                <button
                  className="admin-primary-button"
                  type="submit"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Save changes'
                      : 'Create event'}
                </button>

                <button
                  className="admin-secondary-button"
                  type="button"
                  onClick={cancelForm}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {showForm && <hr />}

          {loadingEvents ? (
            <div className="admin-loading">Loading events...</div>
          ) : events.length === 0 ? (
            <div className="admin-empty">
              <CalendarDays size={30} />
              <p>No events have been created yet.</p>
              <p>Use "Add event" to create the centre's first event.</p>
            </div>
          ) : (
            <div className="admin-event-list">
              {events.map(event => (
                <article className="admin-event-card" key={event.id}>
                  {event.hasCoverImage && (
                    <img
                      className="admin-event-cover"
                      src={`${API_URL}/events/${event.id}/cover-image`}
                      alt={`${event.title} cover`}
                    />
                  )}

                  <div className="admin-event-info">
                    <h3>{event.title}</h3>
                    <p>{formatEventDate(event.eventDate)}</p>

                    {event.location && <p>{event.location}</p>}

                    <p>{event.description}</p>

                    <span
                      className={`admin-status ${
                        event.isPublished ? 'published' : ''
                      }`}
                    >
                      {event.isPublished ? 'Published' : 'Unpublished'}
                    </span>
                  </div>

                  <div className="admin-event-actions">
                    <button
                      type="button"
                      className="admin-action-button"
                      onClick={() => startEditing(event)}
                    >
                      <Pencil size={13} /> Edit
                    </button>

                    <button
                      type="button"
                      className="admin-action-button"
                      onClick={() => togglePublish(event)}
                    >
                      {event.isPublished ? 'Unpublish' : 'Publish'}
                    </button>

                    <button
                      type="button"
                      className="admin-action-button danger"
                      onClick={() => deleteEvent(event)}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
