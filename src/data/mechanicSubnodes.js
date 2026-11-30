export const MECHANIC_SUBNODE_TYPES = {
  progressiveFeedback: {
    id: 'progressiveFeedback', label: 'Progressive Feedback Mod', color: '#58C7A6', icon: 'zap',
    purpose: 'Forces the designer to define how success in one part of the task makes the next part easier or more obvious. Creates a positive feedback loop so players feel progress.',
    attachesTo: ['cooperation', 'taskTemplate'], category: 'gameplayModifiers',
    fields: [
      { key: 'feedbackType', label: 'Feedback Type', type: 'multiselect', required: true, options: ['Visual cue', 'Audio cue', 'Physical unlock', 'Information reveal', 'Reduced difficulty', 'Time bonus'] },
      { key: 'triggerCondition', label: 'Trigger Condition', type: 'text', required: true, placeholder: 'What event or progress triggers this feedback?' },
      { key: 'effectDescription', label: 'Effect Description', type: 'textarea', required: true, placeholder: 'What becomes easier, clearer, or more rewarding for the players?' },
      { key: 'strengthIntensity', label: 'Strength / Intensity', type: 'segments', options: ['Subtle', 'Moderate', 'Strong', 'Dramatic'] },
      { key: 'canStack', label: 'Can this happen more than once?', type: 'checkbox' },
    ],
  },
  failSafeScaffolding: {
    id: 'failSafeScaffolding', label: 'Help when players get stuck', color: '#E8D25C', icon: 'layers',
    purpose: 'Provides structured ways to recover from failure or near-failure. Prevents players from feeling like total failures when they were close to succeeding.',
    attachesTo: ['cooperation', 'taskTemplate'], category: 'gameplayModifiers',
    fields: [
      { key: 'hintLevelCount', label: 'Hint Levels', type: 'number', required: true, compactWidth: true },
      { key: 'hintTrigger', label: 'Hint Trigger', type: 'select', required: true, options: ['Time passed', 'Failed attempts', 'Facilitator call', 'Player request', 'Custom'] },
      { key: 'easierAlternativeEnabled', label: 'Easier Alternative Path', type: 'checkbox' },
      { key: 'easierAlternativePath', label: 'Alternative Path Notes', type: 'textarea', showWhen: node => !!node.fields?.easierAlternativeEnabled },
      { key: 'partialCreditRule', label: 'Partial Credit Rule', type: 'text', showWhen: node => !!node.fields?.easierAlternativeEnabled },
      { key: 'skipEnabled', label: 'Skip Option', type: 'checkbox' },
      { key: 'skipCondition', label: 'Skip Condition / Consequence', type: 'textarea', showWhen: node => !!node.fields?.skipEnabled },
      { key: 'gracePeriodMinutes', label: 'Grace Period', type: 'number', suffix: 'minutes', showWhen: node => !!node.fields?.skipEnabled },
    ],
  },
  escalatingPressure: {
    id: 'escalatingPressure', label: 'Increasing pressure', color: '#E86464', icon: 'clock',
    purpose: 'Creates growing urgency and difficulty during the task. Pressure can increase through time, physical demand, environmental changes, or other escalating factors.',
    attachesTo: ['cooperation', 'taskTemplate'], category: 'gameplayModifiers',
    fields: [
      { key: 'pressureType', label: 'Pressure Type', type: 'multiselect', required: true, options: ['Time', 'Physical demand', 'Environmental change', 'Noise/light', 'Resource drain', 'NPC pressure'] },
      { key: 'baseDurationMinutes', label: 'Base Duration', type: 'number', required: true, suffix: 'minutes' },
      { key: 'escalationTrigger', label: 'Escalation Trigger', type: 'text', required: true },
      { key: 'escalationEffect', label: 'Escalation Effect', type: 'textarea', required: true },
      { key: 'canBePaused', label: 'Can Be Paused', type: 'checkbox' },
    ],
  },
  cooperativeEthosRole: {
    id: 'cooperativeEthosRole', label: 'Cooperative Ethos / Role Mod', color: '#A87BF0', icon: 'user',
    purpose: 'Defines how cooperation should emerge in the task, either through differentiated roles or synchronized team actions, and sets the expected social tone of play.',
    attachesTo: ['cooperation', 'taskTemplate'], category: 'gameplayModifiers',
    fields: [
      { key: 'cooperationStyle', label: 'Cooperation Style', type: 'select', required: true, options: ['Differentiated roles', 'Synchronized action', 'Relay', 'Parallel tracks', 'Shared planning'] },
      { key: 'roleSuggestions', label: 'Role Suggestions', type: 'textarea' },
      { key: 'ethosTone', label: 'Ethos Tone', type: 'select', required: true, options: ['Calm trust', 'Urgent coordination', 'Playful chaos', 'Mutual support', 'Leadership rotation'] },
      { key: 'ethosToneGuidance', label: 'Ethos Tone Guidance', type: 'readonly', required: true },
      { key: 'teamDiscussionPrompt', label: 'Team Discussion Prompt', type: 'text' },
    ],
  },
  noSoloEnforcer: {
    id: 'noSoloEnforcer', label: 'No-Solo Enforcer', color: '#F08CB4', icon: 'cross',
    purpose: 'Structurally prevents a single player from completing the task alone by enforcing physical, spatial, or timing requirements.',
    attachesTo: ['cooperation', 'taskTemplate'], category: 'gameplayModifiers',
    fields: [
      { key: 'enforcementType', label: 'Enforcement Type', type: 'multiselect', required: true, options: ['Simultaneous actions', 'Physical distance', 'Different information', 'Multiple props', 'Timing split', 'Role lock'] },
      { key: 'minimumPlayers', label: 'Minimum Players', type: 'number', required: true },
    ],
  },
  arbitration: {
    id: 'arbitration', label: 'Arbitration Mod', color: '#5CA8F5', icon: 'flag',
    purpose: 'Handles situations where real-world conditions create uncertainty or variance. Provides tolerance and fallback rules.',
    attachesTo: ['cooperation', 'taskTemplate', '*'], category: 'gameplayModifiers',
    fields: [
      { key: 'varianceHandling', label: 'Variance Handling', type: 'select', required: true, options: ['Strict', 'Small tolerance', 'Generous tolerance', 'Facilitator judgment'] },
      { key: 'toleranceDescription', label: 'Tolerance Description', type: 'text' },
      { key: 'partialCreditRule', label: 'Partial Credit Rule', type: 'text' },
      { key: 'facilitatorOverride', label: 'Facilitator Override', type: 'checkbox' },
      { key: 'logging', label: 'Logging', type: 'checkbox' },
    ],
  },
  teamDiscussionPrompt: {
    id: 'teamDiscussionPrompt', label: 'Team Discussion Prompt', color: '#43BF87', icon: 'book',
    purpose: 'Allows the designer to insert a specific question or prompt that the team should discuss before, during, or after a task. This subnode is reusable across many different tasks.',
    attachesTo: ['cooperation', 'taskTemplate', '*'], reusable: true, category: 'gameplayModifiers',
    fields: [
      { key: 'discussionPrompt', label: 'Discussion Prompt', type: 'textarea', required: true },
      { key: 'whenToUse', label: 'When to Use', type: 'select', options: ['Before task', 'During task', 'After task', 'Between attempts'] },
    ],
  },
  facilitatorNote: {
    id: 'facilitatorNote', label: 'Facilitator Note', color: '#8B92A6', icon: 'pin',
    purpose: 'A simple, reusable note that can be attached to any task or subnode. It contains guidance for the person running the game.',
    attachesTo: ['cooperation', 'taskTemplate', '*'], reusable: true, category: 'supporting',
    fields: [
      { key: 'facilitatorGuidance', label: 'Facilitator Guidance', type: 'textarea', required: true },
    ],
  },
  triggerDelay: {
    id: 'triggerDelay', label: 'Trigger Delay', color: '#5CA8F5', icon: 'clock',
    purpose: 'Adds a delay before the sensor or actuator activates after the trigger condition is met.',
    attachesTo: ['sensorNode', 'actuatorNode', '*'], reusable: true, category: 'gameplayModifiers',
    fields: [
      { key: 'purpose', label: 'Purpose', type: 'readonly', required: true },
      { key: 'delayDuration', label: 'Delay Duration', type: 'text', required: true },
      { key: 'delayType', label: 'Delay Type', type: 'select', options: ['Fixed', 'Random', 'Variable'] },
    ],
  },
  frequencyControl: {
    id: 'frequencyControl', label: 'Frequency Control', color: '#E8D25C', icon: 'clock',
    purpose: 'Deprecated. Limit how often this happens now lives inside Sensor and Actuator nodes.',
    attachesTo: ['sensorNode', 'actuatorNode', 'taskTemplate', '*'], reusable: true, category: 'gameplayModifiers',
    deprecated: true, hiddenFromPalette: true,
    fields: [
      { key: 'purpose', label: 'Purpose', type: 'readonly', required: true },
      { key: 'maxTriggersPerSession', label: 'Max Triggers per Session', type: 'text', required: true },
      { key: 'cooldown', label: 'Cooldown / Frequency Rule', type: 'text' },
    ],
  },
  multipleOutputLogic: {
    id: 'multipleOutputLogic', label: 'Multi-Output Resolver', color: '#A87BF0', icon: 'swap',
    purpose: 'Defines different outputs based on different input conditions.',
    attachesTo: ['sensorNode', 'actuatorNode', '*'], reusable: true, category: 'gameplayModifiers',
    fields: [
      { key: 'purpose', label: 'Purpose', type: 'readonly', required: true },
      { key: 'inputConditions', label: 'Input Conditions', type: 'textarea', required: true },
      { key: 'correspondingOutputs', label: 'Corresponding Outputs', type: 'textarea', required: true },
      { key: 'defaultOutput', label: 'Default Output', type: 'text' },
    ],
  },
  conditionalActivation: {
    id: 'conditionalActivation', label: 'Conditional Activation', color: '#E0A23C', icon: 'flag',
    purpose: 'Requires additional conditions to be met before the sensor or actuator can activate.',
    attachesTo: ['sensorNode', 'actuatorNode', '*'], reusable: true, category: 'gameplayModifiers',
    fields: [
      { key: 'purpose', label: 'Purpose', type: 'readonly', required: true },
      { key: 'requiredConditions', label: 'Required Conditions', type: 'textarea', required: true },
      { key: 'logicType', label: 'Logic Type', type: 'select', options: ['AND', 'OR'] },
    ],
  },
  value: {
    id: 'value', label: 'Value', color: '#E8D25C', icon: 'pin',
    purpose: 'Defines numeric or tradable value of an item or resource.',
    attachesTo: ['*'], reusable: true, category: 'gameplayModifiers',
    fields: [
      { key: 'purpose', label: 'Purpose', type: 'readonly', required: true },
      { key: 'initialValue', label: 'Initial Value', type: 'text' },
      { key: 'currentValue', label: 'Current Value', type: 'text' },
      { key: 'maxValue', label: 'Max Value', type: 'text' },
    ],
  },
  lifespan: {
    id: 'lifespan', label: 'Lifespan', color: '#43BF87', icon: 'clock',
    purpose: 'Defines how long this item or resource persists.',
    attachesTo: ['*'], reusable: true, category: 'gameplayModifiers',
    fields: [
      { key: 'purpose', label: 'Purpose', type: 'readonly', required: true },
      { key: 'lifespanType', label: 'Lifespan Type', type: 'select', required: true, options: ['Task only', 'Full session/game', 'Permanent', 'Custom'] },
      { key: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  spendUseRule: {
    id: 'spendUseRule', label: 'Spend / Use Rule', color: '#E0A23C', icon: 'swap',
    purpose: 'Defines how this item or resource can be spent or used.',
    attachesTo: ['*'], reusable: true, category: 'gameplayModifiers',
    fields: [
      { key: 'purpose', label: 'Purpose', type: 'readonly', required: true },
      { key: 'usageRules', label: 'Usage Rules', type: 'textarea', required: true },
      { key: 'limitations', label: 'Limitations', type: 'textarea' },
    ],
  },
  spectrumOfYesOutcomes: {
    id: 'spectrumOfYesOutcomes', label: 'Spectrum of Yes Outcomes', color: '#8B7BF5', icon: 'layers',
    purpose: 'Defines the graduated outcome levels for the task, from best to worst.',
    attachesTo: ['cooperation', 'taskTemplate', '*'], reusable: true, category: 'gameplayModifiers',
    fields: [
      { key: 'purpose', label: 'Purpose', type: 'readonly', required: true },
      { key: 'outcomeLevels', label: 'Outcome Levels', type: 'textarea', required: true },
      { key: 'yesAndDescription', label: 'Yes and', type: 'textarea' },
      { key: 'yesDescription', label: 'Yes', type: 'textarea' },
      { key: 'yesButDescription', label: 'Yes but', type: 'textarea' },
      { key: 'noButDescription', label: 'No but', type: 'textarea' },
      { key: 'noDescription', label: 'No', type: 'textarea' },
      { key: 'noAndDescription', label: 'No and', type: 'textarea' },
      { key: 'defaultSelection', label: 'Default Selection', type: 'multiselect', options: ['Yes and', 'Yes', 'Yes but', 'No but', 'No', 'No and'] },
    ],
  },
  readinessStatus: {
    id: 'readinessStatus', label: 'Readiness Status', color: '#6FD9A7', icon: 'flag',
    purpose: 'Shows the current development or readiness state of the attached element.',
    attachesTo: ['*'], reusable: true, category: 'supporting',
    fields: [
      { key: 'purpose', label: 'Purpose', type: 'readonly', required: true },
      { key: 'status', label: 'Status', type: 'select', required: true, options: ['Draft', 'In Progress', 'Ready for Testing', 'Ready', 'Retired'] },
      { key: 'notes', label: 'Notes', type: 'textarea' },
    ],
  },
  player: {
    id: 'player', label: 'Player', color: '#5CA8F5', icon: 'user',
    purpose: 'Selects one or more players from the game player database.',
    attachesTo: ['*'], reusable: true, category: 'supporting',
    fields: [
      { key: 'playerIds', label: 'Players', type: 'playerRefs' },
    ],
  },
  team: {
    id: 'team', label: 'Team', color: '#E0A23C', icon: 'layers',
    purpose: 'Selects one or more teams from the game team database.',
    attachesTo: ['*'], reusable: true, category: 'supporting',
    fields: [
      { key: 'teamIds', label: 'Teams', type: 'teamRefs' },
    ],
  },
  comment: {
    id: 'comment', label: 'Comment', color: '#E8D25C', icon: 'book',
    purpose: 'Freeform comment or designer note attached to any element.',
    attachesTo: ['*'], reusable: true, category: 'supporting',
    fields: [
      { key: 'purpose', label: 'Purpose', type: 'readonly', required: true },
      { key: 'commentText', label: 'Comment Text', type: 'textarea', required: true },
      { key: 'authorDate', label: 'Author / Date', type: 'text' },
    ],
  },
  coreMechanicModifier: {
    id: 'coreMechanicModifier', label: 'Core Mechanic Modifier', color: '#E0A23C', icon: 'cog',
    purpose: 'Allows the designer to deliberately change one core aspect of the task to create a meaningfully different experience or difficulty level.',
    attachesTo: ['cooperation', 'taskTemplate'], category: 'gameplayModifiers',
    fields: [
      { key: 'variationCategory', label: 'Variation Category', type: 'select', required: true, options: ['Timing', 'Space', 'Body limit', 'Information', 'Props', 'Sensors', 'Resources', 'Difficulty'] },
      { key: 'variationDescription', label: 'Variation Description', type: 'textarea', required: true },
      { key: 'canBeCombined', label: 'Can Be Combined', type: 'checkbox' },
    ],
  },
  actionTypePattern: {
    id: 'actionTypePattern', label: 'Action Type Pattern', color: '#58C7A6', icon: 'cog',
    description: 'Choose a human-readable action pattern, then define its advantages, effects, and variations. Saved values can be recalled whenever that mechanism is selected again.',
    attachesTo: ['action', 'actionSequence', 'cooperation', 'taskTemplate', '*'], reusable: true, category: 'gameplayModifiers',
    fields: [],
  },
};

// Purpose is catalogue guidance, never an editable game field.
for (const meta of Object.values(MECHANIC_SUBNODE_TYPES)) meta.fields = (meta.fields || []).filter(field => field.key !== 'purpose');

export const MECHANIC_SUBNODE_KINDS = Object.keys(MECHANIC_SUBNODE_TYPES);
