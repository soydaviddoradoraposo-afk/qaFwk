// Artillery processor for custom logic
module.exports = {
  generateRandomEmail: function(context, events, done) {
    const random = Math.random().toString(36).substring(7);
    context.vars.email = `test-${random}@example.com`;
    return done();
  },
  
  generateRandomUserId: function(context, events, done) {
    context.vars.userId = Math.floor(Math.random() * 10000);
    return done();
  }
};

