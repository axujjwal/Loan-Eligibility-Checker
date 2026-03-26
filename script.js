const form = document.getElementById("eligibility-form");

if (form) {
  const FIXED_INTEREST_RATE = 32;

  const monthlyIncomeInput = document.getElementById("monthly-income");
  const expectedLoanAmountInput = document.getElementById("expected-loan-amount");
  const ageInput = document.getElementById("age");
  const employmentTypeInput = document.getElementById("employment-type");
  const loanPurposeInput = document.getElementById("loan-purpose");
  const loanTenureInput = document.getElementById("loan-tenure");
  const resetButton = document.getElementById("reset-btn");

  const eligibleEmiOutput = document.getElementById("eligible-emi");
  const approvedLoanOutput = document.getElementById("approved-loan");
  const totalRepaymentOutput = document.getElementById("total-repayment");
  const interestRateOutput = document.getElementById("interest-rate-output");
  const statusText = document.getElementById("status-text");
  const statusBanner = document.getElementById("status-banner");
  const resultGrid = document.getElementById("result-grid");
  const resultNote = document.getElementById("result-note");

  const fields = [
    {
      input: monthlyIncomeInput,
      error: document.getElementById("monthly-income-error"),
      label: "Monthly income",
      validate: (value) => value > 0
    },
    {
      input: expectedLoanAmountInput,
      error: document.getElementById("expected-loan-amount-error"),
      label: "Expected loan amount",
      validate: (value) => value > 0
    },
    {
      input: ageInput,
      error: document.getElementById("age-error"),
      label: "Age",
      validate: (value) => value > 0
    },
    {
      input: employmentTypeInput,
      error: document.getElementById("employment-type-error"),
      label: "Employment type",
      validate: (value) => value !== ""
    },
    {
      input: loanPurposeInput,
      error: document.getElementById("loan-purpose-error"),
      label: "Purpose of loan",
      validate: (value) => value !== ""
    },
    {
      input: loanTenureInput,
      error: document.getElementById("loan-tenure-error"),
      label: "Loan tenure",
      validate: (value) => value > 0
    }
  ];

  const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  function formatCurrency(value) {
    return currencyFormatter.format(Number.isFinite(value) ? value : 0);
  }

  function showError(field, message) {
    field.input.classList.toggle("invalid", Boolean(message));
    field.error.textContent = message;
  }

  function validateField(field) {
    const rawValue = field.input.value.trim();
    const value = field.input.tagName === "SELECT" ? rawValue : Number(rawValue);

    if (!rawValue) {
      showError(field, `${field.label} is required.`);
      return false;
    }

    if (!field.validate(value)) {
      showError(field, `Enter a valid ${field.label.toLowerCase()}.`);
      return false;
    }

    showError(field, "");
    return true;
  }

  function validateInputs() {
    let isValid = true;

    for (const field of fields) {
      if (!validateField(field)) {
        isValid = false;
      }
    }

    return isValid;
  }

  function setStatus(state, message, note) {
    statusBanner.classList.remove("neutral", "eligible", "not-eligible", "animated");
    resultGrid.classList.remove("animated");

    statusBanner.classList.add(state);
    statusText.textContent = message;
    resultNote.textContent = note;

    // Restart animation whenever a new result is shown.
    void statusBanner.offsetWidth;
    statusBanner.classList.add("animated");
    resultGrid.classList.add("animated");
  }

  function setOutputs(eligibleEmi = 0, approvedLoanAmount = 0, totalRepayment = 0) {
    eligibleEmiOutput.textContent = formatCurrency(eligibleEmi);
    approvedLoanOutput.textContent = formatCurrency(approvedLoanAmount);
    totalRepaymentOutput.textContent = formatCurrency(totalRepayment);
    interestRateOutput.textContent = `${FIXED_INTEREST_RATE}% p.a.`;
  }

  function calculateMaximumLoan(eligibleEmi, tenureMonths) {
    const monthlyRate = FIXED_INTEREST_RATE / 12 / 100;

    // Handle zero-interest cases so the formula does not divide by zero.
    if (monthlyRate === 0) {
      return eligibleEmi * tenureMonths;
    }

    const compoundFactor = Math.pow(1 + monthlyRate, tenureMonths);
    return eligibleEmi * ((compoundFactor - 1) / (monthlyRate * compoundFactor));
  }

  function calculateTotalRepayment(loanAmount, tenureMonths) {
    const monthlyRate = FIXED_INTEREST_RATE / 12 / 100;

    if (loanAmount <= 0 || tenureMonths <= 0) {
      return 0;
    }

    if (monthlyRate === 0) {
      return loanAmount;
    }

    // Equal monthly repayment amount based on the selected tenure.
    const compoundFactor = Math.pow(1 + monthlyRate, tenureMonths);
    const monthlyRepayment =
      (loanAmount * monthlyRate * compoundFactor) /
      (compoundFactor - 1);

    return monthlyRepayment * tenureMonths;
  }

  function resetResults() {
    setOutputs();
    setStatus(
      "neutral",
      "Awaiting Input",
      "Enter all fields and click the button to check whether you are eligible."
    );
  }

  function checkEligibility() {
    if (!validateInputs()) {
      setOutputs(0, 0);
      setStatus("not-eligible", "Incomplete Details", "Please correct the highlighted fields.");
      return;
    }

    const monthlyIncome = Number(monthlyIncomeInput.value);
    const expectedLoanAmount = Number(expectedLoanAmountInput.value);
    const age = Number(ageInput.value);
    const tenureMonths = Number(loanTenureInput.value);

    // With no existing EMI input, use 50% of monthly income as the eligible EMI.
    const eligibleEmi = monthlyIncome * 0.5;

    if (age < 21 || age > 60) {
      setOutputs(Math.max(eligibleEmi, 0), 0);
      setStatus("not-eligible", "Not Eligible", "Applicants must be between 21 and 60 years old.");
      return;
    }

    if (eligibleEmi <= 0) {
      setOutputs(eligibleEmi, 0);
      setStatus("not-eligible", "Not Eligible", "Your eligible EMI must be greater than zero.");
      return;
    }

    const maximumLoan = calculateMaximumLoan(eligibleEmi, tenureMonths);

    if (!Number.isFinite(maximumLoan) || maximumLoan <= 0) {
      setOutputs(eligibleEmi, 0);
      setStatus("not-eligible", "Not Eligible", "Unable to calculate a valid loan amount with these values.");
      return;
    }

    if (expectedLoanAmount > maximumLoan) {
      setOutputs(eligibleEmi, 0);
      setStatus(
        "not-eligible",
        "Not Eligible",
        "Your expected loan amount is higher than the maximum eligible loan amount."
      );
      return;
    }

    // Cap approval to the requested amount unless the applicant earns at least 1 lakh per month.
    const approvedLoanAmount = monthlyIncome >= 100000
      ? maximumLoan
      : Math.min(maximumLoan, expectedLoanAmount);

    const totalRepayment = calculateTotalRepayment(approvedLoanAmount, tenureMonths);

    setOutputs(eligibleEmi, approvedLoanAmount, totalRepayment);
    setStatus("eligible", "Eligible", "You meet the basic eligibility rules based on the entered details.");
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    checkEligibility();
  });

  for (const field of fields) {
    field.input.addEventListener("blur", () => {
      validateField(field);
    });

    field.input.addEventListener("input", () => {
      if (field.input.classList.contains("invalid") || field.error.textContent) {
        validateField(field);
      }
    });

    if (field.input.tagName === "SELECT") {
      field.input.addEventListener("change", () => {
        validateField(field);
      });
    }
  }

  resetButton.addEventListener("click", () => {
    form.reset();

    for (const field of fields) {
      showError(field, "");
    }

    resetResults();
  });

  resetResults();
}
