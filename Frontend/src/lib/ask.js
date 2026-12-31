let question = null;
const listeners = new Set();
const show = (next) => {
  question = next;
  listeners.forEach((listener) => listener());
};

export const currentQuestion = () => question;
export const onQuestion = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Shows a question with two buttons, `yes` and `no`. Resolves to whether `yes` was pressed. */
export const ask = ({ title, text, yes, no }) =>
  new Promise((resolve) => {
    question?.answer(false); // there is one question at a time
    const answer = (agreed) => {
      if (question?.answer === answer) show(null);
      resolve(agreed);
    };
    show({ title, text, yes, no, answer });
  });
