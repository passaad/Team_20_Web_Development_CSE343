const express = require('express');
const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const asyncHandler = require('../helpers/asyncHandler');
const config = require('../config');

const router = express.Router();

const stopWords = [
  'the', 'and', 'for', 'with', 'this', 'that', 'was', 'were', 'are', 'had',
  'has', 'have', 'but', 'not', 'very', 'from', 'they', 'them', 'then', 'than',
  'into', 'out', 'all', 'its', 'our', 'you', 'your'
];

function isStopWord(word) {
  for (let i = 0; i < stopWords.length; i++) {
    if (stopWords[i] === word) {
      return true;
    }
  }
  return false;
}

function topWords(counts, howMany) {
  const top = [];
  for (let i = 0; i < howMany; i++) {
    let best = '';
    let bestCount = 0;

    const words = Object.keys(counts);
    for (let j = 0; j < words.length; j++) {
      const word = words[j];
      if (counts[word] > bestCount) {
        best = word;
        bestCount = counts[word];
      }
    }

    if (best === '') {
      break;
    }
    top.push(best);
    delete counts[best];
  }
  return top;
}

function averageStars(comments) {
  let totalStars = 0;
  for (let i = 0; i < comments.length; i++) {
    totalStars = totalStars + comments[i].stars;
  }
  return (totalStars / comments.length).toFixed(1);
}

function buildSummary(comments) {
  const counts = {};
  let totalStars = 0;

  for (let i = 0; i < comments.length; i++) {
    totalStars = totalStars + comments[i].stars;
    const clean = comments[i].text.toLowerCase().replace(/[^a-z ]/g, ' ');
    const words = clean.split(' ');

    for (let j = 0; j < words.length; j++) {
      const word = words[j];
      if (word.length < 4 || isStopWord(word)) {
        continue;
      }
      if (counts[word] === undefined) {
        counts[word] = 0;
      }
      counts[word] = counts[word] + 1;
    }
  }

  if (comments.length === 0) {
    return {
      summary: 'There are no comments yet, so there is nothing to summarize.',
      count: 0,
      average: null,
      source: 'local'
    };
  }

  const average = (totalStars / comments.length).toFixed(1);
  const words = topWords(counts, 3);

  let summary = 'Users left ' + comments.length + ' comment(s) with an average of ' + average + ' stars.';
  if (words.length > 0) {
    summary = summary + ' They mentioned: ' + words.join(', ') + '.';
  }

  return {
    summary: summary,
    count: comments.length,
    average: average,
    source: 'local'
  };
}

async function summarizeWithAi(comments) {
  let text = '';
  for (let i = 0; i < comments.length; i++) {
    text = text + comments[i].attendeeName + ': ' + comments[i].text + '\n';
  }

  const controller = new AbortController();
  const timeout = setTimeout(function () {
    controller.abort();
  }, 10000);

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + config.aiKey
      },
      body: JSON.stringify({
        model: config.aiModel,
        max_tokens: 200,
        messages: [
          { role: 'system', content: 'You write a short summary of attendee comments for an event.' },
          { role: 'user', content: text }
        ]
      }),
      signal: controller.signal
    });

    if (response.ok === false) {
      throw new Error('The AI provider answered with status ' + response.status + '.');
    }

    const data = await response.json();
    const summary = data.choices[0].message.content;

    return {
      summary: summary,
      count: comments.length,
      average: averageStars(comments),
      source: 'ai'
    };
  } finally {
    clearTimeout(timeout);
  }
}

const requestLog = new Map();

function rateLimitSummary(req, res, next) {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  let entry = requestLog.get(ip);

  if (entry === undefined || now - entry.startedAt >= 60000) {
    entry = { startedAt: now, count: 0 };
  }

  entry.count = entry.count + 1;
  requestLog.set(ip, entry);

  if (entry.count > 10) {
    res.status(429).json({ message: 'Too many summary requests. Please try again in a minute.' });
    return;
  }

  next();
}

router.get('/:eventId', rateLimitSummary, asyncHandler(async function (req, res) {
  if (mongoose.isValidObjectId(req.params.eventId) === false) {
    return res.status(400).json({ message: 'That id is not valid.' });
  }

  const comments = await Comment.find({ eventId: req.params.eventId });

  if (comments.length === 0) {
    res.json(buildSummary(comments));
    return;
  }

  if (config.aiKey !== '') {
    try {
      const result = await summarizeWithAi(comments);
      res.json(result);
      return;
    } catch (requestError) {
      console.warn('AI summary failed, using the local summary: ' + requestError.message);
    }
  } else {
    console.warn('No AI key is set (OPENROUTER_API_KEY or OPENAI_API_KEY), using the local summary.');
  }

  res.json(buildSummary(comments));
}));

module.exports = router;
module.exports.buildSummary = buildSummary;
