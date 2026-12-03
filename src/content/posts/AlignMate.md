---
title: "AlignMate: Enhancing Sense of Control in Long-Form Human–AI Collaboration through Structured Interaction Tree"
published: 2026-12-02
description: "A conversation tree for working with AI over many turns. Each branch keeps the decisions, messages and task plan that led to a draft."
tags: [AI,Python,LLM]
category: "Publications"
draft: false
seriesCategory: "Publications"
seriesCategoryDescription: "My Publications"
series: "Published Work"
seriesDescription: "A collection of completed research publications"
---

*Accepted by CHII.*

Paper link will be updated after publication.

::github{repo="D-K-Deng/AlignMate"}

Long conversations with an AI assistant rarely follow a straight line. A
writing task might begin with a broad idea, move through several outlines, and
then return to an earlier decision when a new direction emerges. As the
conversation grows, users may need to search through previous exchanges,
reconstruct why a decision was made, and remind the assistant of the task’s
current direction.

AlignMate is a workspace designed to support this kind of long-form human–AI
collaboration. It connects a task plan with a tree of conversation
checkpoints. Users can revisit an earlier exchange, see the progress associated
with it, and start a new branch while keeping the original path available.
A separate Consultor panel also provides space to clarify a request before
sending it to the main conversation.

#### Understanding Long-Form Collaboration

We began by examining 27 long conversations shared by 12 people from their
everyday use of AI assistants. The conversations covered tasks such as
creative design, planning, professional writing, and programming. Nine
contributors also took part in interviews about how their goals changed and
how they managed earlier decisions during a task.

Participants described several recurring difficulties. As exchanges became
longer, it was harder to maintain an overview of the task and find the
information needed to continue. Revisiting a decision often meant scrolling
through a long history. Exploring a different direction could also introduce
new details into the same conversation, making the main task harder to follow.

We then asked six contributors to mark meaningful boundaries in one of their
own conversations and compared their choices with checkpoints proposed by a
model. The comparison showed that a useful boundary depends on the task and
the person doing it. A small clarification may belong within an ongoing
subtask, while a change in approach may be a point the user wants to revisit
later.

These findings shaped four goals for AlignMate:

- Make task progress and important decisions easier to see.
- Help users return to earlier conversation states.
- Support alternative directions while preserving previous paths.
- Provide a place to clarify intentions without interrupting the main task.

#### Planning with Milestones

AlignMate organizes high-level task plans into **milestones**. Each milestone
represents a stage of work and has a status such as pending, in progress, or
completed.

The system proposes an initial plan from the user’s input. Users can review
and edit it, and as the task develops, the system can suggest updates for
them to accept or modify. This gives users a view of the overall task while
leaving room to change the plan.

Each conversation branch keeps its own milestone sequence and progress. A
writer exploring two versions of an outline can therefore continue each one
with the plan associated with that branch.

#### Revisiting and Branching with Checkpoints

AlignMate groups meaningful segments of conversation into **checkpoints** and
arranges them in a tree called the MemoTree. Each checkpoint includes a
summary that helps users find an earlier exchange without reading through the
entire conversation. Users can also inspect the messages behind the summary.

Checkpoints are generated with model assistance using configurable triggers,
such as a change in goal, a completed subtask, or a decision point. When a
checkpoint corresponds to a completed milestone, the interface links the two,
making it easier to see how a conversation segment relates to task progress.

Selecting a checkpoint restores the associated conversation context and
planning state. Users can then start a new branch from that point. For
example, if a writing assistant marks an outline as final too early, the
writer can return to an earlier checkpoint and try another opening. The
original path remains available for comparison or further work.

![The checkpoint tree beside the milestone plan, with checkpoint C4 selected and milestone 2 complete.](/image/studies/alignmate-checkpoints.webp)

*Selecting C4 brings back the conversation at that checkpoint. The orange
marker shows how far the task had progressed.*

#### Clarifying Requests with the Consultor

Sometimes a user knows what they want to work on but has not yet decided how
to ask. AlignMate includes a separate panel called the **Consultor** for
clarifying intentions and refining prompts.

In one interface example, a designer wants to understand which steps of a
hospital kiosk are difficult for older adults. The designer may want to
identify the difficult steps, explain the reasons behind them, or explore
both. The Consultor proposes possible interpretations and helps formulate a
prompt based on the user’s selection.

The Consultor can reference the current checkpoint context, while keeping its
own discussion history separate from the main task conversation.

![Checkpoint preferences and an editable milestone on the left, with the Consultor refining the kiosk designer’s question on the right.](/image/studies/alignmate-planning-consultor.webp)

#### Refining the Interface

Before the main study, we conducted a pilot with seven participants. Their
feedback led to several changes in the interface.

Participants found the MemoTree crowded when all milestones were visible, so
we added a control to show or hide the milestone plan. Automatic checkpoints
did not always match how participants wanted to organize their work, which led
to configurable triggers. Participants also wanted to revise task plans and
change the order of stages, so we made milestones editable and added user
confirmation for proposed updates.

#### A Five-Day User Study

We recruited 25 people for a study comparing AlignMate with a linear
chat-only interface. Eighteen completed the study. Each participant chose two
tasks from the same area of their own work or study and used one system for
each task. The order of the two systems was counterbalanced.

Both systems used the same model for the main conversation, although they
managed conversation context differently. After using each system,
participants completed questionnaires. We also examined interaction logs and
conducted interviews.

#### What Participants Did

Participants used milestones to organize and revise their task plans. Some
described beginning with a vague goal and using the proposed milestones to
think through the stages of the work. Others used the visible plan to return
to their main objective when a conversation moved toward a peripheral topic.

Across the 18 participants, twelve created at least one branch. Some returned
to a checkpoint to restate their requirements and explore another direction.
Checkpoints also served as a way to locate information. One participant
described using the summaries as a table of contents when assembling a final
document.

Participants used the Consultor at different points in their work, often
early in a task. They described using it to break down a specific activity or
discuss how to phrase a request before continuing in the main conversation.

#### Findings and Limitations

On a seven-point questionnaire, participants rated their task-specific sense
of control at **5.62 with AlignMate and 4.64 with linear chat**. The paired
difference remained statistically significant after correction for multiple
comparisons (adjusted *p* = .013).

Usability scores averaged 59.72 for AlignMate and 70.42 for the linear
interface on a 100-point scale. The difference did not reach statistical
significance. Measures of workload and trust also showed no statistically
significant differences between the two conditions.

The study compared the complete AlignMate system with a linear chat
interface. It therefore cannot attribute the result to any one feature. The
two systems also managed context differently, and the study did not
independently assess task efficiency or the quality of participants’ final
outputs. As conversation trees grow, navigating and managing branches may
also become more demanding.

#### Conclusion

AlignMate brings task planning and conversation history together so that
users can see their progress, revisit earlier states, and explore alternative
directions. In the study, participants used milestones, checkpoints, and the
Consultor in different ways to organize their work and refine their
intentions.

The findings suggest that connecting a task plan with revisitable
conversation states can support participants’ sense of control in long-form
collaboration. They also point to a continuing design challenge: providing
enough structure to help people navigate their work while keeping that
structure manageable as conversations grow.
