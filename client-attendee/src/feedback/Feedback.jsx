import React, { useEffect, useState } from 'react';
import {
  commentsFor,
  hasConfirmedBooking,
  addComment,
  summarizeComments,
  flagOrganizer
} from './feedbackApi.js';

function Stars({ value, onChange }) {
  const buttons = [];
  for (let star = 1; star <= 5; star++) {
    let className = 'star';
    if (star <= value) {
      className = 'star on';
    }
    buttons.push(
      <button key={star} type="button" className={className} onClick={() => onChange(star)}>★</button>
    );
  }
  return <span className="stars">{buttons}</span>;
}

export default function Feedback({ event, notice, version }) {
  const [comments, setComments] = useState([]);
  const [canComment, setCanComment] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [stars, setStars] = useState(5);
  const [flagReason, setFlagReason] = useState('');
  const [summary, setSummary] = useState('');
  const [summarySource, setSummarySource] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(function () {
    let active = true;

    async function load() {
      try {
        const list = await commentsFor(event.id);
        const allowed = await hasConfirmedBooking(event.id);
        if (active) {
          setComments(list);
          setCanComment(allowed);
          setError('');
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
        }
      }
    }

    load();
    return function stop() {
      active = false;
    };
  }, [event.id, version]);

  async function postComment() {
    try {
      await addComment(event.id, commentText, stars);
      setCommentText('');
      setStars(5);
      const list = await commentsFor(event.id);
      setComments(list);
      notice('Comment added.');
    } catch (requestError) {
      notice(requestError.message, 'error');
    }
  }

  async function getSummary() {
    setSummaryLoading(true);
    setSummary('');
    setSummarySource('');
    try {
      const result = await summarizeComments(event.id);
      setSummary(result.summary);
      setSummarySource(result.source);
    } catch (requestError) {
      notice(requestError.message, 'error');
    }
    setSummaryLoading(false);
  }

  async function submitFlag() {
    try {
      await flagOrganizer(event, flagReason);
      setFlagReason('');
      notice('Organizer flagged.');
    } catch (requestError) {
      notice(requestError.message, 'error');
    }
  }

  const rows = [];
  for (let i = 0; i < comments.length; i++) {
    const comment = comments[i];
    rows.push(
      <div className="item comment-item" key={comment.id}>
        <div className="comment-head">
          <b>{comment.attendeeName}</b>
          <span className="comment-stars">{'★'.repeat(comment.stars)}</span>
        </div>
        <div className="comment-text">{comment.text}</div>
      </div>
    );
  }

  let commentBox = <p className="muted">Book a confirmed ticket to comment and rate this event.</p>;
  if (canComment) {
    commentBox = (
      <div className="comment-form">
        <Stars value={stars} onChange={setStars} />
        <textarea value={commentText} onChange={e => setCommentText(e.target.value)}
          placeholder="Tell others what you think" />
        <button onClick={postComment}>Post Comment</button>
      </div>
    );
  }

  let summaryButton = 'Summarize comments';
  if (summaryLoading) {
    summaryButton = 'Summarizing...';
  }

  let summaryLabel = 'Basic summary';
  if (summarySource === 'ai') {
    summaryLabel = 'AI-generated';
  }

  return (
    <div className="feedback">
      <h3>Comments</h3>
      {error !== '' && <p className="error">{error}</p>}
      {rows}
      {commentBox}

      <h3>AI summary</h3>
      <button onClick={getSummary} disabled={summaryLoading}>{summaryButton}</button>
      {summary !== '' && (
        <p className="muted ai-summary">
          <span className="summary-source">{summaryLabel}</span> {summary}
        </p>
      )}

      <h3>Flag this organizer</h3>
      <textarea value={flagReason} onChange={e => setFlagReason(e.target.value)}
        placeholder="Why are you flagging this organizer?" />
      <button onClick={submitFlag}>Flag organizer</button>
    </div>
  );
}
