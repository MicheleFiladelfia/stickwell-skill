# Code that the learner writes in the site

Only when the goal is programming and the learner wants it.

```js
{ q, make: 'function sum(xs) {\n}', lang: 'js', setup: '', tests: [['sum([1, 2])', 3], …], solution: '…', why }
```

- **Short:** 5 to 25 lines, one function, query or small block, with 3 to 6 tests, edge cases included. Boilerplate goes into `setup`.
- **On a computer only.** On phones the site shows the tests and the solution instead of the editor, and quiz and review leave these questions out. So each idea also needs a question that a phone can ask: `order`, `fill`, `lines`, `write`.
- **JavaScript** runs in the browser. `ts`, `py`, `sql`, `cpp`, `c`, `java`, `go`, `rust`, `ruby` and `bash` run on the computer of the learner, when the site is opened with `Open.command`, `Open.bat` or `Open.sh`. That code is a real program with their rights, not in a sandbox: say so when you hand over, and that a site from somebody they do not trust is not opened this way. Without it, the learner compares with the solution.
- Results can be numbers (tolerance `1e-9`), strings, lists and objects. Keys of a Python or Ruby dictionary count as texts: `{ 1: 2 }` fits `{1: 2}`. C: no lists. C++: no objects. Bash: text and exit codes.
- A test can check the method: `['/power\\(/.test(String(power).split("{").slice(1).join())', true, 'it calls itself']`. The third part is what the learner reads.
- `vary` works with `make` in JavaScript only.
- **Another language:** `SITE.runners = { lua: { ext: 'lua', run: ['lua', '{file}'] } }`, with `compile` if needed, and a `harness` on the question that holds `{{CODE}}` and prints `PASS 0` or `FAIL 1 what it gave` for each test.
- The checker runs the solution, which has to pass, and the starting code, which has to fail, in every language that is installed here.

Longer work belongs outside the page: `TRY` with a `practice/` folder (starter files, data, build commands).
