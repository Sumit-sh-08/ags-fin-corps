/* ==========================================================================
   AGS Fin Corp — contact.js
   Accessible client-side validation for the consultation form.

   This form intentionally does not post to a third-party service.
   It validates the fields, then opens the visitor's email app with the
   details pre-filled. Change the address in contact.html:
       <form data-contact-form data-email="you@example.com">
   ========================================================================== */

(function () {
  "use strict";

  var form = document.querySelector("[data-contact-form]");
  if (!form) return;

  var status = form.querySelector("[data-form-status]");
  var emailAddress = form.getAttribute("data-email") || "agsstocks@gmail.com";
  var honeypot = form.elements.namedItem("company");

  /* ------------------------------------------------------------------
     Plan snapshot hand-off from tools.html
     If the visitor built a plan and followed the "review this plan"
     link, pre-fill the enquiry for them. Stored only in this browser's
     session and cleared once used.
     ------------------------------------------------------------------ */
  var planServices = {
    "Wealth creation": "Wealth & investments",
    Retirement: "Retirement planning",
    Home: "Home or business loan",
    "Child's education": "Wealth & investments",
    Protection: "Insurance & protection"
  };

  try {
    var planDraft = window.sessionStorage.getItem("ags-plan-draft");
    var messageField = form.elements.namedItem("message");
    var serviceField = form.elements.namedItem("service");

    if (planDraft && messageField && !messageField.value.trim()) {
      messageField.value = planDraft;

      var goalMatch = /Goal: (.+)/.exec(planDraft);
      var suggestedService = goalMatch ? planServices[goalMatch[1].trim()] : "";

      if (serviceField && suggestedService) {
        var serviceValid = Array.prototype.some.call(
          serviceField.options,
          function (option) {
            return option.value === suggestedService;
          }
        );
        if (serviceValid) serviceField.value = suggestedService;
      }

      window.sessionStorage.removeItem("ags-plan-draft");
    }
  } catch (error) {
    /* Storage unavailable: the form simply starts empty. */
  }

  var fieldNames = ["name", "email", "phone", "message", "consent"];

  var rules = {
    name: function (value) {
      return value.trim().length >= 2
        ? ""
        : "Please enter your full name.";
    },
    email: function (value) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
        ? ""
        : "Please enter a valid email address.";
    },
    phone: function (value) {
      if (!value.trim()) return "";
      return /^[+()\d\s.-]{7,20}$/.test(value.trim())
        ? ""
        : "Please enter a valid phone number.";
    },
    message: function (value) {
      return value.trim().length >= 10
        ? ""
        : "Please share a little more, at least 10 characters.";
    },
    consent: function (_value, input) {
      return input.checked ? "" : "Please confirm we may contact you.";
    }
  };

  var getError = function (name) {
    return form.querySelector('[data-error-for="' + name + '"]');
  };

  var clearError = function (name) {
    var input = form.elements.namedItem(name);
    var error = getError(name);

    if (error) {
      error.textContent = "";
      error.hidden = true;
    }

    if (input && input.closest) {
      var field = input.closest(".field");
      if (field) field.classList.remove("has-error");
    }

    if (input) input.removeAttribute("aria-invalid");
  };

  var showError = function (name, message) {
    var input = form.elements.namedItem(name);
    var error = getError(name);

    if (error) {
      error.textContent = message;
      error.hidden = false;
    }

    if (input && input.closest) {
      var field = input.closest(".field");
      if (field) field.classList.add("has-error");
    }

    if (input) input.setAttribute("aria-invalid", "true");
  };

  var validateField = function (name) {
    var input = form.elements.namedItem(name);
    if (!input) return "";

    var message = rules[name] ? rules[name](input.value || "", input) : "";
    if (message) showError(name, message);
    else clearError(name);
    return message;
  };

  /* Clear an error as soon as the visitor corrects the field. */
  form.addEventListener("input", function (event) {
    var name = event.target.name;
    if (fieldNames.indexOf(name) === -1) return;
    if (event.target.getAttribute("aria-invalid") === "true") {
      validateField(name);
    }
  });

  form.addEventListener("change", function (event) {
    if (event.target.name === "consent") validateField("consent");
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    /** Honeypot field: real visitors never fill it. */
    if (honeypot && honeypot.value) return;

    var firstInvalid = null;

    fieldNames.forEach(function (name) {
      var message = validateField(name);
      if (message && !firstInvalid) {
        firstInvalid = form.elements.namedItem(name);
      }
    });

    if (firstInvalid) {
      firstInvalid.focus({ preventScroll: false });
      return;
    }

    var nameValue = (form.elements.namedItem("name").value || "").trim();
    var emailValue = (form.elements.namedItem("email").value || "").trim();
    var phoneValue = (form.elements.namedItem("phone").value || "").trim();
    var serviceValue =
      (form.elements.namedItem("service").value || "").trim();
    var messageValue = (form.elements.namedItem("message").value || "").trim();

    var subject =
      "Website enquiry — " +
      (serviceValue || "General") +
      " — " +
      nameValue;

    var body = [
      "Name: " + nameValue,
      "Email: " + emailValue,
      "Phone: " + (phoneValue || "Not provided"),
      "Service: " + (serviceValue || "General enquiry"),
      "",
      messageValue,
      "",
      "Submitted from the AGS Fin Corp website."
    ].join("\n");

    var mailto =
      "mailto:" +
      emailAddress +
      "?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(body);

    if (status) {
      status.hidden = false;
      status.textContent = "";

      status.append(
        docPiece(
          "Your email app should open with your details. If it does not, please email "
        )
      );

      var emailLink = docPiece(emailAddress, "a");
      emailLink.href = "mailto:" + emailAddress;
      status.append(emailLink, docPiece(". We reply within one business day."));
    }

    window.location.href = mailto;
  });

  /**
   * Tiny helper to create text nodes or links without innerHTML.
   * Keeps any submitted values out of the DOM as executable markup.
   */
  function docPiece(text, tag) {
    if (!tag) return document.createTextNode(text);
    var node = document.createElement(tag);
    node.textContent = text;
    return node;
  }
})();
