import type { PatternCategory } from './patterns';

export type ComparisonLang = 'JavaScript' | 'Python';

export interface ComparisonColumn {
  patternId: string;
  name: string;
  category: PatternCategory;
  goal: string;
  whenToPick: string;
  keyClue: string;
  commonTrap: string;
  analogy: string;
  decisionCue: string;
  code: Record<ComparisonLang, string>;
}

export interface PatternComparison {
  id: string;
  title: string;
  subtitle: string;
  ruleOfThumb: string;
  codeScenario: string;
  columns: ComparisonColumn[];
}

export const PATTERN_COMPARISONS: PatternComparison[] = [
  {
    id: 'strategy-vs-state',
    title: 'Strategy vs State',
    subtitle: 'Swapping algorithms vs evolving lifecycle behavior',
    ruleOfThumb:
      'Use Strategy when the caller picks how to do a task. Use State when the object itself changes behavior as its internal status evolves.',
    codeScenario: 'Same checkout domain — caller-chosen pricing rules vs self-advancing order status.',
    columns: [
      {
        patternId: 'strategy',
        name: 'Strategy',
        category: 'Behavioral',
        goal: 'Swap interchangeable algorithms cleanly.',
        whenToPick: 'Checkout needs Card, PayPal, or Crypto rules chosen by the user.',
        keyClue: 'Caller passes the strategy in; strategies stay unaware of each other.',
        commonTrap: 'Letting strategies mutate the context status or chain into each other.',
        analogy: 'Picking car, bike, or walk mode in a maps app.',
        decisionCue: 'The caller actively picks which behavior to run.',
        code: {
          JavaScript: `const cardPay = (amt) => amt * 1.02;
const walletPay = (amt) => amt;

function checkout(amount, strategy) {
  return strategy(amount); // caller picks
}

checkout(100, cardPay);   // 102
checkout(100, walletPay); // 100`,
          Python: `def card_pay(amt):
    return amt * 1.02

def wallet_pay(amt):
    return amt

def checkout(amount, strategy):
    return strategy(amount)  # caller picks

checkout(100, card_pay)    # 102
checkout(100, wallet_pay)  # 100`,
        },
      },
      {
        patternId: 'state',
        name: 'State',
        category: 'Behavioral',
        goal: 'Change behavior automatically per lifecycle stage.',
        whenToPick: 'An order behaves differently across Pending, Paid, Shipped, or Cancelled.',
        keyClue: 'Each state class triggers the transition to the next state.',
        commonTrap: 'Using State when a single stateless function or switch would do.',
        analogy: 'A traffic light cycling from red to green to yellow.',
        decisionCue: 'The object moves through stages on its own.',
        code: {
          JavaScript: `class Pending {
  next(order) { order.state = new Paid(); }
  label() { return 'Awaiting payment'; }
}
class Paid {
  next(order) { order.state = new Shipped(); }
  label() { return 'Ready to ship'; }
}
class Order {
  constructor() { this.state = new Pending(); }
  advance() { this.state.next(this); } // self-transitions
}`,
          Python: `class Pending:
    def next(self, order):
        order.state = Paid()
    def label(self): return "Awaiting payment"

class Paid:
    def next(self, order):
        order.state = Shipped()
    def label(self): return "Ready to ship"

class Order:
    def __init__(self): self.state = Pending()
    def advance(self): self.state.next(self)`,
        },
      },
    ],
  },
  {
    id: 'factory-method-vs-abstract-factory',
    title: 'Factory Method vs Abstract Factory',
    subtitle: 'One product type vs a coordinated family',
    ruleOfThumb:
      'Factory Method creates one product type. Abstract Factory creates a matched family of related products that belong together.',
    codeScenario: 'Same UI / alert domain — building one notifier vs a matched light/dark widget kit.',
    columns: [
      {
        patternId: 'factory-method',
        name: 'Factory Method',
        category: 'Creational',
        goal: 'Delegate creation of a single object to a helper or subclass.',
        whenToPick: 'You need one Notifier (Email or SMS) selected by config or input.',
        keyClue: 'One creation method returning one base interface.',
        commonTrap: 'Stuffing unrelated multi-component setup into one huge factory function.',
        analogy: 'Ordering a single drink from a coffee shop menu.',
        decisionCue: 'I need one interchangeable object type.',
        code: {
          JavaScript: `function createNotifier(channel) {
  if (channel === 'sms') return new SmsNotifier();
  return new EmailNotifier();
}

const notifier = createNotifier('sms');
notifier.send('Order confirmed');`,
          Python: `def create_notifier(channel: str):
    if channel == "sms":
        return SmsNotifier()
    return EmailNotifier()

notifier = create_notifier("sms")
notifier.send("Order confirmed")`,
        },
      },
      {
        patternId: 'abstract-factory',
        name: 'Abstract Factory',
        category: 'Creational',
        goal: 'Create whole groups of compatible objects together.',
        whenToPick: 'Dark mode must supply matching buttons, modals, and inputs at once.',
        keyClue: 'Multiple create* methods grouped under one theme/platform factory.',
        commonTrap: 'Adding it early when you only have one product family and no variants.',
        analogy: 'Buying a coordinated dining table and matching chairs set.',
        decisionCue: 'Several objects must always match the same theme.',
        code: {
          JavaScript: `class DarkUiFactory {
  createButton() { return new DarkButton(); }
  createModal() { return new DarkModal(); }
}

function renderDialog(factory) {
  const modal = factory.createModal();
  const btn = factory.createButton(); // guaranteed match
  return { modal, btn };
}`,
          Python: `class DarkUiFactory:
    def create_button(self): return DarkButton()
    def create_modal(self): return DarkModal()

def render_dialog(factory):
    modal = factory.create_modal()
    btn = factory.create_button()  # guaranteed match
    return modal, btn`,
        },
      },
    ],
  },
  {
    id: 'adapter-decorator-facade',
    title: 'Adapter vs Decorator vs Facade',
    subtitle: 'Translating, layering, or simplifying existing code',
    ruleOfThumb:
      'Adapter translates an interface, Decorator stacks extra behavior on the same interface, and Facade hides a complex subsystem behind one simple API.',
    codeScenario: 'Same API client domain — adapting a legacy SDK, adding retries, or hiding multi-step startup.',
    columns: [
      {
        patternId: 'adapter',
        name: 'Adapter',
        category: 'Structural',
        goal: 'Make two incompatible interfaces work together.',
        whenToPick: 'A third-party SDK expects XML or different method names than your app.',
        keyClue: 'Outer interface differs from the wrapped object’s interface.',
        commonTrap: 'Adding new business logic instead of strictly translating signatures.',
        analogy: 'A travel power plug converter.',
        decisionCue: 'Two APIs clash on method names or shapes.',
        code: {
          JavaScript: `class LegacyMailer {
  dispatchXml(xml) { /* old SDK */ }
}

class MailerAdapter {
  constructor(legacy) { this.legacy = legacy; }
  send(to, body) {
    return this.legacy.dispatchXml(\`<m to="\${to}">\${body}</m>\`);
  }
}`,
          Python: `class LegacyMailer:
    def dispatch_xml(self, xml: str): ...

class MailerAdapter:
    def __init__(self, legacy): self.legacy = legacy
    def send(self, to: str, body: str):
        xml = f'<m to="{to}">{body}</m>'
        return self.legacy.dispatch_xml(xml)`,
        },
      },
      {
        patternId: 'decorator',
        name: 'Decorator',
        category: 'Structural',
        goal: 'Add optional layers of behavior dynamically at runtime.',
        whenToPick: 'Mix logging, caching, and retries without subclass explosion.',
        keyClue: 'Wrapper implements the exact same interface as the object inside.',
        commonTrap: 'Changing the return type or breaking substitutability with the wrapped object.',
        analogy: 'Adding extra cheese, olives, or jalapeños to a pizza.',
        decisionCue: 'Stack optional behaviors without editing base code.',
        code: {
          JavaScript: `function withLogging(sender) {
  return {
    send(to, body) {
      console.log('Sending to', to);
      return sender.send(to, body); // same interface
    },
  };
}

const mail = withLogging(baseMailer);`,
          Python: `class LoggingSender:
    def __init__(self, sender): self.sender = sender
    def send(self, to: str, body: str):
        print("Sending to", to)
        return self.sender.send(to, body)  # same interface

mail = LoggingSender(base_mailer)`,
        },
      },
      {
        patternId: 'facade',
        name: 'Facade',
        category: 'Structural',
        goal: 'Simplify a complicated group of classes into one entry point.',
        whenToPick: 'A task must call encoder, storage, DB, and alerts in order.',
        keyClue: 'One clean method orchestrating several internal services.',
        commonTrap: 'Turning the facade into a giant god object that holds all logic itself.',
        analogy: 'One remote button that turns on TV, soundbar, and console.',
        decisionCue: 'Callers juggle too many internal steps for one task.',
        code: {
          JavaScript: `class WelcomeFacade {
  constructor(db, mail, analytics) {
    Object.assign(this, { db, mail, analytics });
  }
  onboard(user) {
    this.db.save(user);
    this.mail.send(user.email, 'Welcome!');
    this.analytics.track('signup', user.id);
  }
}`,
          Python: `class WelcomeFacade:
    def __init__(self, db, mail, analytics):
        self.db, self.mail, self.analytics = db, mail, analytics

    def onboard(self, user):
        self.db.save(user)
        self.mail.send(user["email"], "Welcome!")
        self.analytics.track("signup", user["id"])`,
        },
      },
    ],
  },
  {
    id: 'observer-vs-mediator',
    title: 'Observer vs Mediator',
    subtitle: 'One-to-many broadcasts vs centralized coordination',
    ruleOfThumb:
      'Observer broadcasts one-to-many events from a subject. Mediator centralizes complex two-way conversations between many peers.',
    codeScenario: 'Same app event domain — broadcasting an order event vs coordinating form controls.',
    columns: [
      {
        patternId: 'observer',
        name: 'Observer',
        category: 'Behavioral',
        goal: 'Notify subscribed listeners whenever data or state changes.',
        whenToPick: 'Email, SMS, and push services should react when an order ships.',
        keyClue: 'Subscribe/unsubscribe list with one-way broadcast notifications.',
        commonTrap: 'Forgetting to unsubscribe listeners, causing memory leaks or double runs.',
        analogy: 'YouTube channel notifications sent to subscribers.',
        decisionCue: 'One event should fan out to many listeners.',
        code: {
          JavaScript: `class EventBus {
  listeners = new Set();
  subscribe(fn) { this.listeners.add(fn); }
  emit(data) { this.listeners.forEach((fn) => fn(data)); }
}

const bus = new EventBus();
bus.subscribe((id) => sendEmail(id));
bus.subscribe((id) => sendPush(id));
bus.emit('ORD-42');`,
          Python: `class EventBus:
    def __init__(self): self.listeners = []
    def subscribe(self, fn): self.listeners.append(fn)
    def emit(self, data):
        for fn in self.listeners:
            fn(data)

bus = EventBus()
bus.subscribe(send_email)
bus.subscribe(send_push)
bus.emit("ORD-42")`,
        },
      },
      {
        patternId: 'mediator',
        name: 'Mediator',
        category: 'Behavioral',
        goal: 'Stop peers from talking directly to each other in a tangled web.',
        whenToPick: 'Form inputs, buttons, and validators coordinate complex UI rules.',
        keyClue: 'Every participant sends messages to one central hub object.',
        commonTrap: 'Moving zero-coupling into a bloated mediator that knows every tiny detail.',
        analogy: 'An airport air-traffic control tower coordinating planes.',
        decisionCue: 'Many peers have tangled back-and-forth rules.',
        code: {
          JavaScript: `class SignupMediator {
  notify(field, state) {
    if (field === 'terms' || field === 'email') {
      const ok = state.terms && state.email.includes('@');
      this.submitBtn.disabled = !ok; // central rule
    }
  }
}`,
          Python: `class SignupMediator:
    def __init__(self, submit_btn):
        self.submit_btn = submit_btn

    def notify(self, field, state):
        if field in ("terms", "email"):
            ok = state["terms"] and "@" in state["email"]
            self.submit_btn.disabled = not ok  # central rule`,
        },
      },
    ],
  },
  {
    id: 'builder-vs-prototype',
    title: 'Builder vs Prototype',
    subtitle: 'Step-by-step assembly vs cloning a preset',
    ruleOfThumb:
      'Builder constructs a complex object step by step. Prototype clones an existing pre-configured object to skip expensive setup.',
    codeScenario: 'Same report domain — assembling custom query options vs cloning a saved preset.',
    columns: [
      {
        patternId: 'builder',
        name: 'Builder',
        category: 'Creational',
        goal: 'Assemble an object with many optional parameters cleanly.',
        whenToPick: 'Constructing a Report, HTTP request, or Query with 8+ optional fields.',
        keyClue: 'Chained setter methods ending in .build().',
        commonTrap: 'Writing a verbose Builder class for objects with just 2–3 simple options.',
        analogy: 'Building a custom sandwich step by step at the counter.',
        decisionCue: 'I assemble custom objects from many optional fields.',
        code: {
          JavaScript: `class ReportBuilder {
  opts = {};
  title(t) { this.opts.title = t; return this; }
  format(f) { this.opts.format = f; return this; }
  includeCharts() { this.opts.charts = true; return this; }
  build() { return Object.freeze({ ...this.opts }); }
}

const rpt = new ReportBuilder().title('Q4').format('pdf').build();`,
          Python: `class ReportBuilder:
    def __init__(self): self._opts = {}
    def title(self, t): self._opts["title"] = t; return self
    def fmt(self, f): self._opts["format"] = f; return self
    def include_charts(self): self._opts["charts"] = True; return self
    def build(self): return dict(self._opts)

rpt = ReportBuilder().title("Q4").fmt("pdf").build()`,
        },
      },
      {
        patternId: 'prototype',
        name: 'Prototype',
        category: 'Creational',
        goal: 'Duplicate an existing configured instance efficiently.',
        whenToPick: 'Spawning enemy templates or document drafts from a preloaded blueprint.',
        keyClue: 'A .clone() method copying current field values.',
        commonTrap: 'Shallow-copying nested arrays or objects so edits leak back to the template.',
        analogy: 'Photocopying a filled-out template form.',
        decisionCue: 'I already have a ready template and need copies.',
        code: {
          JavaScript: `class ReportTemplate {
  constructor(config) { this.config = config; }
  clone(overrides = {}) {
    return new ReportTemplate({
      ...structuredClone(this.config),
      ...overrides,
    });
  }
}

const q4 = baseTemplate.clone({ title: 'Q4' });`,
          Python: `import copy

class ReportTemplate:
    def __init__(self, config): self.config = config
    def clone(self, **overrides):
        copied = copy.deepcopy(self.config)
        copied.update(overrides)
        return ReportTemplate(copied)

q4 = base_template.clone(title="Q4")`,
        },
      },
    ],
  },
];
