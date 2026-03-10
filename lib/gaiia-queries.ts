// All GraphQL query strings for the gaiia API

// ── Connection Test ──────────────────────────────────────────────────────────

export const CONNECTION_TEST = `{
  products(first: 1) { totalCount }
}`;

// ── Schema Discovery (introspection) ─────────────────────────────────────────

export const SCHEMA_INTROSPECTION = `{
  accountFilterType: __type(name: "AccountFilter") {
    inputFields { name type { name kind ofType { name } } }
  }
  invoicesFilterType: __type(name: "InvoicesFilter") {
    inputFields { name type { name kind ofType { name } } }
  }
  ticketFilterType: __type(name: "TicketFilter") {
    inputFields { name type { name kind ofType { name } } }
  }
  orderFilterType: __type(name: "OrderFilter") {
    inputFields { name type { name kind ofType { name } } }
  }
  accountType: __type(name: "Account") {
    fields { name type { name kind ofType { name } } }
  }
  invoiceType: __type(name: "Invoice") {
    fields { name type { name kind ofType { name } } }
  }
  ticketType: __type(name: "Ticket") {
    fields { name type { name kind ofType { name } } }
  }
  orderType: __type(name: "Order") {
    fields { name type { name kind ofType { name } } }
  }
  billingSubType: __type(name: "BillingSubscription") {
    fields { name type { name kind ofType { name } } }
  }
  productType: __type(name: "Product") {
    fields { name type { name kind ofType { name } } }
  }
  inventoryItemType: __type(name: "InventoryItem") {
    fields { name type { name kind ofType { name } } }
  }
  inventoryLocationType: __type(name: "InventoryLocation") {
    fields { name type { name kind ofType { name } } }
  }
  workOrderType: __type(name: "WorkOrder") {
    fields { name type { name kind ofType { name } } }
  }
  rootQueries: __schema {
    queryType {
      fields { name }
    }
  }
}`;

// ── Accounts ─────────────────────────────────────────────────────────────────

export const ACCOUNTS_COUNT = `
query AccountsCount($first: Int!, $filter: AccountFilter) {
  accounts(first: $first, filter: $filter) {
    totalCount
  }
}`;

export const ACCOUNTS_FULL = `
query AccountsFull($first: Int!, $after: String) {
  accounts(first: $first, after: $after) {
    totalCount
    nodes {
      id
      name
      readableId
      status {
        id
        name
        type
      }
      type {
        id
        name
      }
      activationDate
      primaryContact {
        firstName
        lastName
        email
        mobilePhone
      }
      physicalAddress {
        line1
        line2
        locality
        region
        postalCode
        country
        latitude
        longitude
      }
      tags {
        key
        value
      }
      paymentMethods {
        nodes {
          id
          type
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`;

// ── Invoices ─────────────────────────────────────────────────────────────────

export const INVOICES_COUNT = `
query InvoicesCount($first: Int!, $filter: InvoicesFilter) {
  invoices(first: $first, filter: $filter) {
    totalCount
  }
}`;

export const INVOICES_LIST = `
query InvoicesList($first: Int!, $after: String, $filter: InvoicesFilter) {
  invoices(first: $first, after: $after, filter: $filter) {
    totalCount
    nodes {
      id
      invoiceNumber
      status
      totalAmount
      dueDate
      issueDate
      paidDate
      account {
        id
        name
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`;

// ── Billing Subscriptions ────────────────────────────────────────────────────

export const BILLING_SUBSCRIPTIONS = `
query BillingSubscriptions($first: Int!, $after: String) {
  billingSubscriptions(first: $first, after: $after) {
    totalCount
    nodes {
      id
      status
      account {
        id
        status { type }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`;

export const PRODUCTS_LIST = `
query Products($first: Int!) {
  products(first: $first) {
    totalCount
    nodes {
      id
      name
      description
      type
    }
  }
}`;

// ── Tickets ──────────────────────────────────────────────────────────────────

export const TICKETS_COUNT = `
query TicketsCount($first: Int!, $filter: TicketFilter) {
  tickets(first: $first, filter: $filter) {
    totalCount
  }
}`;

export const TICKETS_LIST = `
query TicketsList($first: Int!, $after: String, $filter: TicketFilter) {
  tickets(first: $first, after: $after, filter: $filter) {
    totalCount
    nodes {
      id
      ticketNumber
      subject
      status
      priority
      createdAt
      resolvedAt
      closedAt
      account {
        id
        name
        physicalAddress {
          latitude
          longitude
        }
      }
      category {
        id
        name
      }
      assignees {
        nodes {
          id
          name
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`;

// ── Orders ───────────────────────────────────────────────────────────────────

export const ORDERS_COUNT = `
query OrdersCount($first: Int!, $filter: OrderFilter) {
  orders(first: $first, filter: $filter) {
    totalCount
  }
}`;

export const ORDERS_LIST = `
query OrdersList($first: Int!, $after: String, $filter: OrderFilter) {
  orders(first: $first, after: $after, filter: $filter) {
    totalCount
    nodes {
      id
      orderNumber
      status
      createdAt
      completedAt
      account {
        id
        name
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`;

// ── Work Orders ──────────────────────────────────────────────────────────────

export const WORK_ORDERS_COUNT = `
query WorkOrdersCount($first: Int!, $filter: WorkOrderFilter) {
  workOrders(first: $first, filter: $filter) {
    totalCount
  }
}`;

export const WORK_ORDERS_LIST = `
query WorkOrdersList($first: Int!, $after: String, $filter: WorkOrderFilter) {
  workOrders(first: $first, after: $after, filter: $filter) {
    totalCount
    nodes {
      id
      status
      priority
      createdAt
      completedAt
      account {
        id
        name
      }
      workType {
        id
        name
      }
      technicians {
        nodes {
          id
          name
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`;

// ── Inventory ────────────────────────────────────────────────────────────────

export const INVENTORY_ITEMS = `
query InventoryItems($first: Int!, $after: String) {
  inventoryItems(first: $first, after: $after) {
    totalCount
    nodes {
      id
      status
      model {
        id
        name
        category {
          id
          name
        }
        manufacturer {
          id
          name
        }
      }
      location {
        id
        name
        address {
          latitude
          longitude
          line1
          locality
          region
        }
      }
      assignation {
        account {
          id
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`;

export const INVENTORY_LOCATIONS = `
query InventoryLocations($first: Int!) {
  inventoryLocations(first: $first) {
    totalCount
    nodes {
      id
      name
      address {
        latitude
        longitude
        line1
        locality
        region
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`;
