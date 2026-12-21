@echo off
rem Visual/motion review of Dal by a Gemini model through Antigravity (agy), read-only (plan mode, commands denied).
rem Run in your own shell from anywhere:  scripts\review-dal.cmd [model] [batches]
rem   model   default gemini-4-carbon-high;  batches default "a b c d e" (see scripts\review\batch-*.md)
rem First capture the screens:  node scripts\review-capture.mjs   (writes shots\review\)
rem Answers go to shots\review\gemini-<batch>.md; merge and check them into shots\review\gemini-review.md.
setlocal
cd /d "%~dp0.."
set MODEL=%~1
if "%MODEL%"=="" set MODEL=gemini-4-carbon-high
set BATCHES=%~2
if "%BATCHES%"=="" set BATCHES=a b c d e
agy usage
for %%B in (%BATCHES%) do (
  echo === batch %%B with %MODEL% ===
  agy -p "Read scripts/review/batch-%%B.md (UTF-8) and do exactly what it says. Read-only: view the listed files, edit nothing, run nothing. Answer in this chat." --model %MODEL% --mode plan --settings scripts\review\agy-settings.json > shots\review\gemini-%%B.md 2> shots\review\gemini-%%B.log
  echo exit=%errorlevel%
)
agy usage
endlocal
