'use strict';

// Worker entry points for an isolated, single-player world. @phyrex resolves
// directly to the pinned world-engine checkout when bundleKernel runs.
const { executePlayerCommand } = require('@phyrex/core/command-engine');
const { playerStateView } = require('@phyrex/core/durable-state-view-engine');
const { advanceDeterministicBatch } = require('phyrex-local-step');

function advance(world) {
  advanceDeterministicBatch(world, 1);
}

function submit(world, playerId, intent) {
  return executePlayerCommand(world, playerId, intent, { publicPlayer: true });
}

function result(world, playerId, id) {
  const log = world.commands?.byId;
  if (!log || !Object.hasOwn(log, id) || log[id].playerId !== playerId) return null;
  const { status, result, updatedAt } = log[id];
  return JSON.parse(JSON.stringify({ id, status, result, updatedAt }));
}

module.exports = { advance, submit, view: playerStateView, result };
