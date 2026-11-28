import React from 'react';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import { Settings } from '../../../lib/collections/index.js';

// The text is written by the administrators, so it is trusted HTML
function Legal({ title, field }) {
  const settings = useTracker(() => {
    Meteor.subscribe('settings');
    return Settings.findOne();
  }, []);
  return (
    <div>
      <h1 className="project-title">{title}</h1>
      <div dangerouslySetInnerHTML={{ __html: settings ? settings[field] : '' }} />
    </div>
  );
}

export const TOSPage = () => <Legal title="Terms of Service" field="TOS" />;
export const PrivacyPage = () => <Legal title="Privacy Policy" field="privacy" />;
