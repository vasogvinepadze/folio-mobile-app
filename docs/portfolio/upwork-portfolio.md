# Folio — A Private Mobile Notebook Built with React Native

## Role

Mobile app developer | React Native and Supabase

## Project description

I built Folio, a private notebook app for iOS and Android, with React Native, Expo, and Supabase. Writers can capture an idea, save it with the keyboard open, and return to their most recently edited notes. I developed the mobile screens and the database rules that keep each notebook private. If a save fails, the draft stays open for retry. If another device has saved a newer edit, Folio protects that version.

## Problem

Writing on a phone is easy until the keyboard covers Save or a connection drops mid-edit. Folio keeps the save action within reach and keeps the text in the open editor after a failed save, so the writer can try again.

## Implemented features

- **Accounts.** Users can register with email and password, confirm their email, sign in, and sign out. Folio restores the session when the app reopens.
- **Notebook.** Users can create, read, edit, and delete plain-text notes. Each note needs a title and can have a body. The dashboard lists recently edited notes first and loads older notes on request.
- **Editing.** Leaving an unsaved note prompts the writer to keep writing or discard changes. Deletion requires confirmation. Edits and deletes check the version the user opened.
- **Profile.** Users can save a display name, including Georgian characters, and see it on the notebook cover.

## Technologies and responsibilities

I built the screens and keyboard-aware editor in JavaScript and JSX with React Native, Expo SDK 58, and Expo Router. I integrated Supabase Auth and wrote the PostgreSQL schema and row-level security policies that limit each user to their own notes and profile. I wrote Node.js tests for account and note workflows and SQL checks for cross-account access.

## Portfolio caption

A private notebook built for iOS and Android. In the demo, Ink Studio adds Weekly Plan to a notebook of meeting notes, daily tasks, and project ideas.
