
const CONFIG = {
  portalUrl: "https://vsb437.examly.io/",
  email: "gspradeep9500@gmail.com",
  password: "gspradeep9500"
};

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Wait until tab finishes loading
async function waitForTabLoad(tabId, timeout = 30000) {
  const currentTab = await chrome.tabs.get(tabId);

  if (currentTab.status === "complete") return;

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("Page loading timeout"));
    }, timeout);

    function cleanup() {
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(listener);
    }

    function listener(updatedTabId, info) {
      if (updatedTabId === tabId && info.status === "complete") {
        cleanup();
        resolve();
      }
    }

    chrome.tabs.onUpdated.addListener(listener);
  });
}

async function startAutomation() {

  const tab = await chrome.tabs.create({
    url: CONFIG.portalUrl,
    active: true
  });

  await waitForTabLoad(tab.id);
  await delay(1500);

  const result = await chrome.scripting.executeScript({
    target: { tabId: tab.id },

    args: [CONFIG.email, CONFIG.password],

    func: async (email, password) => {

      function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
      }

      // Wait for an element
      async function waitForElement(selector, timeout = 30000) {
        const start = Date.now();

        while (Date.now() - start < timeout) {
          const element = document.querySelector(selector);

          if (element) return element;

          await sleep(300);
        }

        throw new Error("Element not found: " + selector);
      }

      // Wait for a visible button using its text
      async function waitForButton(text, timeout = 30000) {
        const start = Date.now();

        while (Date.now() - start < timeout) {

          const buttons = [
            ...document.querySelectorAll("button")
          ];

          const button = buttons.find(btn =>
            btn.innerText.trim().toLowerCase() ===
            text.toLowerCase() &&
            !btn.disabled &&
            btn.offsetParent !== null
          );

          if (button) return button;

          await sleep(300);
        }

        throw new Error(text + " button not found");
      }

      // Update input value and dispatch events
      function enterValue(input, value) {
        const setter = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value"
        ).set;

        input.focus();
        setter.call(input, value);

        input.dispatchEvent(
          new Event("input", { bubbles: true })
        );

        input.dispatchEvent(
          new Event("change", { bubbles: true })
        );
      }

      // Wait for text inside any element
      async function waitForText(text, timeout = 45000) {
        const start = Date.now();

        while (Date.now() - start < timeout) {

          const elements = [...document.querySelectorAll("*")];

          const element = elements.find(el =>
            el.children.length === 0 &&
            el.innerText?.trim().toLowerCase() ===
            text.toLowerCase() &&
            el.offsetParent !== null
          );

          if (element) return element;

          await sleep(400);
        }

        throw new Error("Text not found: " + text);
      }

      // STEP 1: EMAIL
      const emailInput = await waitForElement("#email");

      enterValue(emailInput, email);

      await sleep(700);

      // STEP 2: NEXT
      const nextButton = await waitForButton("Next");

      nextButton.click();

      console.log("Email submitted");

      // STEP 3: PASSWORD
      const passwordInput = await waitForElement(
        "#password",
        30000
      );

      await sleep(500);

      enterValue(passwordInput, password);

      await sleep(700);

      // STEP 4: LOGIN
      const loginButton = await waitForButton("Login");

      loginButton.click();

      console.log("Login clicked");

      // STEP 5: WAIT FOR COURSES
      const coursesText = await waitForText(
        "Courses",
        45000
      );

      await sleep(1000);

      // STEP 6: CLICK COURSES
      const coursesContainer = coursesText.closest(
        "div.t-cursor-pointer"
      ) || coursesText;

      coursesContainer.click();

      console.log("Courses clicked");

      // STEP 7: WAIT FOR DAILY PRACTICE TEST CARD
      const start = Date.now();
      let courseCard = null;

      while (Date.now() - start < 45000) {

        const cards = [
          ...document.querySelectorAll(
            'div[aria-labelledby="card-list"]'
          )
        ];

        courseCard = cards.find(card =>
          card.innerText.toLowerCase().includes(
            "daily practice test"
          )
        );

        if (courseCard) break;

        await sleep(500);
      }

      if (!courseCard) {
        throw new Error(
          "Daily practice Test course card not found"
        );
      }

      // STEP 8: CLICK COURSE CARD
      courseCard.click();

      console.log("Daily practice Test course opened");

      return "Course card clicked successfully!";
    }
  });

  return result[0].result;
}

// Listen for popup request
chrome.runtime.onMessage.addListener(
  (message, sender, sendResponse) => {

    if (message.action === "START_AUTOMATION") {

      startAutomation()
        .then(result => {
          sendResponse({
            success: true,
            message: result
          });
        })
        .catch(error => {
          sendResponse({
            success: false,
            message: error.message
          });
        });

      return true;
    }
  }
);
