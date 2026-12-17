export const maxQuestions = 20;
export const minChoices = 2;
export const maxChoices = 10;

export function validChoices(options, answer) {
  return options.length >= minChoices && options.length <= maxChoices &&
    options.every(Boolean) && new Set(options).size === options.length &&
    Number.isInteger(answer) && answer >= 0 && answer < options.length;
}

export function removeChoice({options, answer}, index) {
  return {
    options: options.filter((_, i) => i !== index),
    answer: answer === index ? null : answer > index ? answer - 1 : answer
  };
}
