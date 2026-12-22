const React = require('react');
const {act, create} = require('react-test-renderer');
const fs = require('fs');
const path = require('path');

const mockFocus = React.createContext(true);
let mockState;
const mockDispatch = jest.fn();

jest.mock('react-redux', () => ({
  useSelector: select => select(mockState),
  useDispatch: () => mockDispatch,
}));
jest.mock('@react-navigation/native', () => ({
  useIsFocused: () => require('react').useContext(mockFocus),
  useFocusEffect: callback => {
    const React = require('react');
    const focused = React.useContext(mockFocus);
    React.useEffect(() => (focused ? callback() : undefined), [callback, focused]);
  },
  useNavigation: () => ({navigate: jest.fn(), goBack: jest.fn()}),
  CommonActions: {reset: jest.fn()},
}));
jest.mock('../src/Utils/Helpers/NetInfo', () => ({__esModule: true, default: () => Promise.resolve()}));
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    fetch: () => Promise.resolve({isConnected: true, isInternetReachable: true}),
    addEventListener: callback => {
      callback({isConnected: true});
      return jest.fn();
    },
  },
  useNetInfo: () => ({isConnected: true, isInternetReachable: true}),
}));
jest.mock('../src/Utils/Helpers/IPServer', () => ({
  getCountryAndDialCode: () => Promise.resolve({country: 'US'}),
}));
jest.mock('../src/Screen/GlobalSupport/AppContext', () => ({
  AppContext: require('react').createContext({setCartcount: jest.fn(), setAddit: jest.fn(), fulldashbaord: []}),
}));
jest.mock('../src/Utils/Helpers/Dimen', () => ({__esModule: true, default: n => n}));
jest.mock('../src/Utils/Helpers/Toast', () => ({__esModule: true, default: jest.fn()}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: props => require('react').createElement('View', props, props.children),
}));

for (const name of ['DetailsPageWebcast/Payment', 'DetailsPageWebcast/AddToCart']) {
  const filename = path.resolve(__dirname, `../src/Screen/${name}.js`);
  const imports = require('@babel/parser')
    .parse(fs.readFileSync(filename, 'utf8'), {sourceType: 'module', plugins: ['jsx']})
    .program.body.filter(n => n.type === 'ImportDeclaration');
  for (const item of imports) {
    const source = item.source.value;
    if (
      source.includes('Components/') ||
      source.includes('Themes/') ||
      source.includes('vector-icons') ||
      source.includes('/Loader') ||
      source.includes('/MyStatusBar') ||
      source.includes('/IntOff') ||
      /^\.\//.test(source) ||
      source.includes('datetime-picker') ||
      source === 'react-native-modal' ||
      source === 'react-native-mask-input'
    ) {
      const modulePath = source.startsWith('.') ? path.resolve(path.dirname(filename), source) : source;
      jest.doMock(modulePath, () => ({
        __esModule: true,
        Masks: {CREDIT_CARD: []},
        default: props => React.createElement(source, props, props.children),
      }));
    }
  }
}

const Payment = require('../src/Screen/DetailsPageWebcast/Payment').default;
const AddToCart = require('../src/Screen/DetailsPageWebcast/AddToCart').default;

const nav = () => ({push: jest.fn(), navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn()});
let trees;

beforeEach(() => {
  jest.useFakeTimers();
  trees = [];
  mockDispatch.mockClear();
  mockState = {
    WebcastReducer: {status: '', walletCheckResponse: {balance: 0}},
    AuthReducer: {status: ''},
    DashboardReducer: {mainprofileResponse: {}},
  };
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(async () => {
  for (const tree of trees) await act(async () => tree.unmount());
  jest.clearAllTimers();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function mount(Component, props) {
  let tree;
  await act(async () => {
    tree = create(React.createElement(mockFocus.Provider, {value: true}, React.createElement(Component, props)));
  });
  trees.push(tree);
  return tree;
}

test('Payment calculates 3.5% fee on discounted 214 instead of original 268 when latestTicketSave has stale 9.38 fee', async () => {
  const tree = await mount(Payment, {
    navigation: nav(),
    route: {
      params: {
        invoiceTxt: {
          invoiceTxt: 'INV-214',
          latestTicketSave: {
            invoice: 'INV-214',
            transaction_fee: 9.38,
            total_amount_with_fee: 277.38,
            tickets: [{itemamt: 268, transaction_fee: 9.38}],
          },
          latestPaymentPrice: {
            subtotalAmount: 214,
            transaction_fee: 7.49,
            processingFeeAmount: 7.49,
            total_amount_with_fee: 221.49,
            totalTicketPrice: 221.49,
            discount_value: 54,
          },
        },
      },
    },
  });

  const rendered = JSON.stringify(tree.toJSON());
  expect(rendered).toContain('US$214');
  expect(rendered).toContain('US$7.49');
  expect(rendered).toContain('US$221.49');
  expect(rendered).not.toContain('US$9.38');
  expect(rendered).not.toContain('US$277.38');
});

test('Payment recalculates 3.5% fee on discounted 214 even if route paymentPrice still carries stale 9.38', async () => {
  const tree = await mount(Payment, {
    navigation: nav(),
    route: {
      params: {
        invoiceTxt: {
          invoiceTxt: 'INV-STALE',
          latestTicketSave: {
            invoice: 'INV-STALE',
            transaction_fee: 9.38,
            total_amount_with_fee: 277.38,
            tickets: [{itemamt: 268, transaction_fee: 9.38}],
          },
          latestPaymentPrice: {
            subtotalAmount: 214,
            transaction_fee: 9.38,
            total_amount_with_fee: 223.38,
            discount_value: 54,
          },
        },
      },
    },
  });

  const rendered = JSON.stringify(tree.toJSON());
  expect(rendered).toContain('US$214');
  expect(rendered).toContain('US$7.49');
  expect(rendered).toContain('US$221.49');
  expect(rendered).not.toContain('US$9.38');
  expect(rendered).not.toContain('US$223.38');
});

test('Payment partial wallet uses 3.5% rate on remaining discounted card balance (114 -> 3.99, total 117.99)', async () => {
  const props = {
    navigation: nav(),
    route: {
      params: {
        invoiceTxt: {
          invoiceTxt: 'INV-WALLET',
          latestTicketSave: {
            invoice: 'INV-WALLET',
            transaction_fee: 9.38,
            total_amount_with_fee: 277.38,
            tickets: [{itemamt: 268, transaction_fee: 9.38}],
          },
          latestPaymentPrice: {
            subtotalAmount: 214,
            transaction_fee: 9.38,
            total_amount_with_fee: 223.38,
          },
        },
      },
    },
  };
  const tree = await mount(Payment, props);
  mockState.WebcastReducer = {
    status: 'WebCast/walletCheckSuccess',
    walletCheckResponse: {balance: 100},
  };
  await act(async () => {
    tree.update(React.createElement(mockFocus.Provider, {value: true}, React.createElement(Payment, props)));
  });

  const rendered = JSON.stringify(tree.toJSON());
  expect(rendered).toContain('US$3.99');
  expect(rendered).toContain('US$117.99');
});

test('AddToCart passes discounted 3.5% fee (7.49) and total (221.49) instead of stale 9.38', async () => {
  const navigation = nav();
  const cartData = {
    tickets: [{payment_id: 1, payment_ticket_id: 10, paid_amount: 268, ticket_qty: 1, transaction_fee: 9.38}],
    total_qty: 1,
    subtotal_amount: 268,
    overall_transaction_fee: 9.38,
    total_amount_with_fee: 277.38,
    total_paid_amount: 268,
  };
  mockState.WebcastReducer = {
    status: '',
    cartdetailsWebcastResponse: {},
    couponWebcastResponse: {},
  };
  const props = {
    navigation,
    route: {
      params: {
        addtocart: {
          cartData,
          coupon: {discounts: true, invoice: 'INV-CART'},
        },
      },
    },
  };

  const tree = await mount(AddToCart, props);
  mockState.WebcastReducer = {
    status: 'WebCast/cartdetailsWebcastSuccess',
    cartdetailsWebcastResponse: {cartData},
    couponWebcastResponse: {},
  };
  await act(async () => {
    tree.update(React.createElement(mockFocus.Provider, {value: true}, React.createElement(AddToCart, props)));
  });
  mockState.WebcastReducer = {
    status: 'WebCast/couponWebcastSuccess',
    cartdetailsWebcastResponse: {cartData},
    couponWebcastResponse: {
      success: true,
      code: 'Successfully applied.',
      gross_value: 268,
      discount_value: 54,
      total_value: 214,
      transaction_fee: 7.49,
    },
  };
  await act(async () => {
    tree.update(React.createElement(mockFocus.Provider, {value: true}, React.createElement(AddToCart, props)));
  });

  const proceedBtn = tree.root.findAll(n => n.props?.text === 'Proceed')[0];
  expect(proceedBtn).toBeTruthy();
  await act(async () => proceedBtn.props.onPress());
  const pushed = navigation.push.mock.calls.find(([screen]) => screen === 'Checkout');
  expect(pushed).toBeTruthy();
  const checkoutSpan = pushed[1].checkoutSpan;
  expect(checkoutSpan.subtotalAmount).toBe(214);
  expect(checkoutSpan.processingFeeAmount).toBe(7.49);
  expect(checkoutSpan.transaction_fee).toBe(7.49);
  expect(checkoutSpan.total_amount_with_fee).toBe(221.49);
  expect(checkoutSpan.cartData.overall_transaction_fee).toBe(7.49);
  expect(checkoutSpan.cartData.total_amount_with_fee).toBe(221.49);
});
