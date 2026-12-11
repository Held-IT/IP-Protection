import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOW_RULE_ID,
  BLOCK_RULE_ID,
  buildBypassRule,
  buildDynamicRules,
  nextSessionRuleId
} from '../src/common/rules.js';

test('one block rule and one higher-priority allow rule', () => {
  const rules = buildDynamicRules(['a.com', 'b.com', 'a.com'], ['b.com']);
  assert.equal(rules.length, 2);
  const block = rules.find((rule) => rule.id === BLOCK_RULE_ID);
  const allow = rules.find((rule) => rule.id === ALLOW_RULE_ID);
  assert.deepEqual(block.condition.requestDomains, ['a.com', 'b.com']);
  assert.equal(block.action.type, 'block');
  assert.equal(allow.action.type, 'allow');
  assert.ok(allow.priority > block.priority);
  assert.ok(block.condition.resourceTypes.includes('main_frame'));
});

test('no allow rule when the allowlist is empty, no rules when nothing is blocked', () => {
  assert.equal(buildDynamicRules(['a.com'], []).length, 1);
  assert.equal(buildDynamicRules([], []).length, 0);
});

test('bypass rules are scoped to one tab and get fresh ids', () => {
  const rule = buildBypassRule(100001, 7, 'grabify.link');
  assert.deepEqual(rule.condition.tabIds, [7]);
  assert.equal(nextSessionRuleId([]), 100001);
  assert.equal(nextSessionRuleId([{ id: 100001 }, { id: 100005 }]), 100006);
});
