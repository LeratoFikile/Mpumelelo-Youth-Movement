
import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  Plus,
  Pencil,
  Trash2,
  LogOut,
  ArrowLeft,
  ImagePlus,
  X,
  Images
} from 'lucide-react';
import './Admin.css';
import logoImage from './assets/logo.png';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5044/api';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const emptyEvent = {
  title: '',
  description: '',
  eventDate: '',
  location: ''
};

const emptyGalleryForm = {
  caption: '',
  eventId: ''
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

function ImageThumbnail({ src, alt, className, onPreview }) {
  return (
    <button
      type="button"
      className={`admin-image-thumbnail ${className}`}
      onClick={onPreview}
      aria-label={`View full-size image: ${alt}`}
    >
      <img src={src} alt="" loading="lazy" />
    </button>
  );
}

export default function Admin() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('');

  const [activeTab, setActiveTab] = useState('events');

  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  const [galleryImages, setGalleryImages] = useState([]);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [galleryForm, setGalleryForm] = useState(emptyGalleryForm);
  const [galleryEditingId, setGalleryEditingId] = useState(null);
  const [showGalleryForm, setShowGalleryForm] = useState(false);
  const [gallerySaving, setGallerySaving] = useState(false);
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);
  const [galleryImagePreview, setGalleryImagePreview] = useState('');

  const [eventForm, setEventForm] = useState(emptyEvent);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [existingImageId, setExistingImageId] = useState(null);
  const [fullImagePreview, setFullImagePreview] = useState(null);
  const imagePreviewCloseRef = useRef(null);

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

  useEffect(() => {
    if (!selectedGalleryImage) {
      setGalleryImagePreview('');
      return;
    }

    const previewUrl = URL.createObjectURL(selectedGalleryImage);
    setGalleryImagePreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedGalleryImage]);

  useEffect(() => {
    if (!fullImagePreview) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';
    imagePreviewCloseRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setFullImagePreview(null);
      } else if (event.key === 'Tab') {
        event.preventDefault();
        imagePreviewCloseRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [fullImagePreview]);

  async function checkSession() {
    setCheckingSession(true);

    try {
      const data = await apiRequest('/auth/session');

      setAuthenticated(true);
      setAdminEmail(data.email || '');
      await Promise.all([loadEvents(), loadGallery()]);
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

  async function loadGallery() {
    setLoadingGallery(true);

    try {
      const data = await apiRequest('/gallery/admin');
      setGalleryImages(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingGallery(false);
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

      await Promise.all([loadEvents(), loadGallery()]);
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
    setGalleryImages([]);
    setShowForm(false);
    setShowGalleryForm(false);
    setSelectedGalleryImage(null);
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

  function startNewGalleryImage() {
    setGalleryEditingId(null);
    setGalleryForm(emptyGalleryForm);
    setSelectedGalleryImage(null);
    setShowGalleryForm(true);
    setError('');
    setFeedback('');
  }

  function startEditingGalleryImage(image) {
    setGalleryEditingId(image.id);
    setGalleryForm({
      caption: image.caption || '',
      eventId: image.eventId ? String(image.eventId) : ''
    });
    setSelectedGalleryImage(null);
    setShowGalleryForm(true);
    setError('');
    setFeedback('');
  }

  function cancelGalleryForm() {
    setShowGalleryForm(false);
    setGalleryEditingId(null);
    setGalleryForm(emptyGalleryForm);
    setSelectedGalleryImage(null);
    setError('');
  }

  function updateGalleryField(field, value) {
    setGalleryForm(previous => ({
      ...previous,
      [field]: value
    }));
  }

  function handleGalleryImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    setFeedback('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a JPEG, PNG or WebP image.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError('The image must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }

    setSelectedGalleryImage(file);
    event.target.value = '';
  }

  async function uploadGalleryImage(imageId) {
    if (!selectedGalleryImage) return;

    const formData = new FormData();
    formData.append('file', selectedGalleryImage);

    await apiRequest(`/gallery/${imageId}/image`, {
      method: 'POST',
      body: formData
    });
  }

  async function handleSaveGalleryImage(event) {
    event.preventDefault();

    if (!galleryEditingId && !selectedGalleryImage) {
      setError('Please choose an image to upload.');
      return;
    }

    setGallerySaving(true);
    setError('');
    setFeedback('');

    try {
      const payload = {
        caption: galleryForm.caption.trim(),
        eventId: galleryForm.eventId ? Number(galleryForm.eventId) : null
      };

      const endpoint = galleryEditingId
        ? `/gallery/${galleryEditingId}`
        : '/gallery';

      const savedImage = await apiRequest(endpoint, {
        method: galleryEditingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });

      const imageId = galleryEditingId || savedImage.id;

      if (selectedGalleryImage) {
        await uploadGalleryImage(imageId);
      }

      setFeedback(
        selectedGalleryImage
          ? 'Gallery image and details saved successfully.'
          : 'Gallery details updated successfully.'
      );
      cancelGalleryForm();
      await loadGallery();
    } catch (err) {
      setError(err.message);
      await loadGallery();
    } finally {
      setGallerySaving(false);
    }
  }

  async function toggleGalleryPublish(image) {
    setError('');
    setFeedback('');

    try {
      const published = !image.isPublished;
      await apiRequest(
        `/gallery/${image.id}/publish?published=${published}`,
        { method: 'PATCH' }
      );

      setFeedback(
        published
          ? 'Gallery image published successfully.'
          : 'Gallery image unpublished successfully.'
      );
      await loadGallery();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteGalleryImage(image) {
    const confirmed = window.confirm(
      `Are you sure you want to delete this gallery image? This cannot be undone.`
    );

    if (!confirmed) return;

    setError('');
    setFeedback('');

    try {
      await apiRequest(`/gallery/${image.id}`, { method: 'DELETE' });
      setFeedback('Gallery image deleted successfully.');
      await loadGallery();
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
            <img className="admin-brand-logo login-logo" src={logoImage} alt="Mpumelelo Youth Movement" />

            <h1>Mpumelelo Youth Movement</h1>
            <p>Sign in to manage the MYM website.</p>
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
          <img className="admin-brand-logo" src={logoImage} alt="Mpumelelo Youth Movement" />

          <div>
            <strong>Mpumelelo Youth Movement</strong>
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
            Manage MYM events and gallery images.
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
          <button
            className={`admin-tab ${activeTab === 'events' ? 'active' : ''}`}
            type="button"
            onClick={() => {
              setActiveTab('events');
              setError('');
              setFeedback('');
            }}
          >
            <CalendarDays size={15} /> Events
          </button>
          <button
            className={`admin-tab ${activeTab === 'gallery' ? 'active' : ''}`}
            type="button"
            onClick={() => {
              setActiveTab('gallery');
              setError('');
              setFeedback('');
              loadGallery();
            }}
          >
            <Images size={15} /> Gallery
          </button>
        </div>

        {activeTab === 'events' && <section className="admin-panel">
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
                  <ImageThumbnail
                    src={imagePreview}
                    alt="Selected event cover"
                    className="admin-form-image-thumbnail"
                    onPreview={() => setFullImagePreview({
                      src: imagePreview,
                      alt: 'Selected event cover'
                    })}
                  />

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
                  <ImageThumbnail
                    src={`${API_URL}/events/${existingImageId}/cover-image`}
                    alt="Current event cover"
                    className="admin-form-image-thumbnail"
                    onPreview={() => setFullImagePreview({
                      src: `${API_URL}/events/${existingImageId}/cover-image`,
                      alt: 'Current event cover'
                    })}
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
                <article
                  className={`admin-event-card ${event.hasCoverImage ? 'has-cover' : ''}`}
                  key={event.id}
                >
                  {event.hasCoverImage && (
                    <ImageThumbnail
                      src={`${API_URL}/events/${event.id}/cover-image`}
                      alt={`${event.title} cover`}
                      className="admin-event-cover-thumbnail"
                      onPreview={() => setFullImagePreview({
                        src: `${API_URL}/events/${event.id}/cover-image`,
                        alt: `${event.title} cover`
                      })}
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
        </section>}

        {activeTab === 'gallery' && (
          <section className="admin-panel">
            <div className="admin-panel-header">
              <div>
                <h2>Manage gallery</h2>
                <p>Add photographs and optionally connect them to an event.</p>
              </div>

              {!showGalleryForm && (
                <button
                  type="button"
                  className="admin-primary-button"
                  onClick={startNewGalleryImage}
                >
                  <Plus size={16} /> Add image
                </button>
              )}
            </div>

            {showGalleryForm && (
              <form className="admin-form" onSubmit={handleSaveGalleryImage}>
                <h3>{galleryEditingId ? 'Edit gallery image' : 'Add a gallery image'}</h3>

                <div className="admin-field">
                  <label htmlFor="gallery-caption">Caption</label>
                  <input
                    id="gallery-caption"
                    type="text"
                    value={galleryForm.caption}
                    onChange={event => updateGalleryField('caption', event.target.value)}
                    minLength={2}
                    maxLength={200}
                    placeholder="Describe this photograph"
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="gallery-event">Related event (optional)</label>
                  <select
                    id="gallery-event"
                    value={galleryForm.eventId}
                    onChange={event => updateGalleryField('eventId', event.target.value)}
                  >
                    <option value="">Not linked to an event</option>
                    {events.map(item => (
                      <option key={item.id} value={item.id}>{item.title}</option>
                    ))}
                  </select>
                </div>

                <div className="admin-field">
                  <label htmlFor="gallery-image">Photograph</label>
                  <input
                    id="gallery-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleGalleryImageChange}
                  />
                  <small>JPEG, PNG or WebP. Maximum file size: 5 MB. Choose a new file to replace the current image.</small>
                </div>

                {galleryImagePreview ? (
                  <div className="admin-image-preview">
                    <ImageThumbnail
                      src={galleryImagePreview}
                      alt="Selected gallery image"
                      className="admin-form-image-thumbnail"
                      onPreview={() => setFullImagePreview({
                        src: galleryImagePreview,
                        alt: 'Selected gallery image'
                      })}
                    />
                    <button
                      type="button"
                      className="admin-action-button danger"
                      onClick={() => setSelectedGalleryImage(null)}
                    >
                      <X size={14} /> Remove selection
                    </button>
                  </div>
                ) : (
                  <div className="admin-image-placeholder">
                    <ImagePlus size={24} />
                    <span>{galleryEditingId ? 'No replacement image selected' : 'No image selected'}</span>
                  </div>
                )}

                <div className="admin-event-actions">
                  <button className="admin-primary-button" type="submit" disabled={gallerySaving}>
                    {gallerySaving ? 'Saving...' : galleryEditingId ? 'Save changes' : 'Add image'}
                  </button>
                  <button className="admin-secondary-button" type="button" onClick={cancelGalleryForm} disabled={gallerySaving}>
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {showGalleryForm && <hr />}

            {loadingGallery ? (
              <div className="admin-loading">Loading gallery...</div>
            ) : galleryImages.length === 0 ? (
              <div className="admin-empty">
                <Images size={30} />
                <p>No gallery images have been added yet.</p>
                <p>Use "Add image" to upload the centre's first photograph.</p>
              </div>
            ) : (
              <div className="admin-gallery-grid">
                {galleryImages.map(image => (
                  <article className="admin-gallery-card" key={image.id}>
                    {image.hasImage && (
                      <ImageThumbnail
                        src={`${API_URL}/gallery/${image.id}/image`}
                        alt={image.caption || 'Gallery photograph'}
                        className="admin-gallery-thumbnail"
                        onPreview={() => setFullImagePreview({
                          src: `${API_URL}/gallery/${image.id}/image`,
                          alt: image.caption || 'Gallery photograph'
                        })}
                      />
                    )}

                    <div className="admin-event-info admin-gallery-info">
                      <h3>{image.caption}</h3>
                      <p>{image.eventId ? `Linked to event #${image.eventId}` : 'Not linked to an event'}</p>
                      <span className={`admin-status ${image.isPublished ? 'published' : ''}`}>
                        {image.isPublished ? 'Published' : 'Unpublished'}
                      </span>
                      {!image.hasImage && <p>Image file still needs to be uploaded.</p>}
                    </div>

                    <div className="admin-event-actions">
                      <button type="button" className="admin-action-button" onClick={() => startEditingGalleryImage(image)}>
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="admin-action-button"
                        onClick={() => toggleGalleryPublish(image)}
                        disabled={!image.hasImage && !image.isPublished}
                      >
                        {image.isPublished ? 'Unpublish' : 'Publish'}
                      </button>
                      <button type="button" className="admin-action-button danger" onClick={() => deleteGalleryImage(image)}>
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {fullImagePreview && (
        <div
          className="admin-image-modal-backdrop"
          onClick={event => {
            if (event.target === event.currentTarget) {
              setFullImagePreview(null);
            }
          }}
        >
          <section
            className="admin-image-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Full-size preview: ${fullImagePreview.alt}`}
          >
            <button
              ref={imagePreviewCloseRef}
              type="button"
              className="admin-image-modal-close"
              onClick={() => setFullImagePreview(null)}
              aria-label="Close image preview"
            >
              <X size={20} />
            </button>
            <img src={fullImagePreview.src} alt={fullImagePreview.alt} />
            <p>{fullImagePreview.alt}</p>
          </section>
        </div>
      )}
    </div>
  );
}
