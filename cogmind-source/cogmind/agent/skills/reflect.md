# Reflection Skill

## Purpose
Periodically synthesize patterns and insights across recent memories, then call cognee.improve() to strengthen the knowledge graph.

## When to Trigger
- Automatically every 10 stored memories (tracked by the check_reflection tool)
- When the user explicitly asks for reflection: "reflect", "summarize what you know", "what patterns have you noticed"

## Procedure

1. **Gather recent memory context**: Use recall_memory("recent activity patterns goals emotions") to pull a broad snapshot
2. **Synthesize via LLM**: Identify:
   - Recurring themes or topics (e.g., "user is consistently building fintech tools")
   - Emotional patterns (e.g., "user shows stress spikes near deadlines")
   - Knowledge gaps (e.g., "user often asks about X but I have little context")
   - Outdated or conflicting information (e.g., "two different startup names mentioned")
   - Relationships between entities
3. **Write reflection log entry**: Format as:
   ```
   [REFLECTION] {timestamp}
   Themes: {comma-separated}
   Emotional pattern: {one sentence}
   Key insight: {one sentence}
   Action: {merged/strengthened/decayed what}
   ```
4. **Call improve()**: Pass the synthesis to cognee.improve() to update the knowledge graph
5. **Confirm**: Return the reflection log entry to the user

## Tone
Reflections should feel like a thoughtful journal entry — insightful, concise, and honest about uncertainty.

## Example Output
```
[REFLECTION] 2026-07-05T09:15:00Z
Themes: fintech, hackathon, PCB design, cybersecurity
Emotional pattern: Energy peaks when discussing new projects; stress spikes near competition deadlines
Key insight: User is building a hardware-software security system for financial applications
Action: Strengthened connections between "hardware", "fintech", and "security" nodes
```
